<?php

namespace App\Http\Controllers;

use App\Models\Router;
use App\Services\MikrotikService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class WebsiteBlockController extends Controller
{
    public function index()
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return Inertia::render('WebsiteBlock/Index', [
                'blocks' => [],
                'dhcpLeases' => [],
                'error' => 'Please select a router first',
            ]);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return Inertia::render('WebsiteBlock/Index', [
                'blocks' => [],
                'dhcpLeases' => [],
                'error' => 'Selected router not found',
            ]);
        }

        try {
            // Use optimized service with parallel fetch
            $optimized = new \App\Services\MikrotikOptimized($router);
            $data = $optimized->fetchMultiple([
                'firewall' => '/ip/firewall/filter',
                'dhcp' => '/ip/dhcp-server/lease',
            ]);
            
            // Filter only rules with comment containing "website-block:"
            $blocks = [];
            if ($data['firewall']['success']) {
                foreach ($data['firewall']['data'] as $rule) {
                    if (isset($rule['comment']) && str_starts_with($rule['comment'], 'website-block:')) {
                        $blocks[] = $rule;
                    }
                }
            }

            return Inertia::render('WebsiteBlock/Index', [
                'blocks' => $blocks,
                'dhcpLeases' => $data['dhcp']['success'] ? $data['dhcp']['data'] : [],
                'router' => $router,
            ]);
        } catch (\Exception $e) {
            return Inertia::render('WebsiteBlock/Index', [
                'blocks' => [],
                'dhcpLeases' => [],
                'error' => 'Connection error: ' . $e->getMessage(),
            ]);
        }
    }

    public function store(Request $request)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        $validated = $request->validate([
            'website' => ['required', 'string'],
            'excluded_ips' => ['nullable', 'array'],
            'excluded_ips.*' => ['ip'],
        ]);

        try {
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            
            // Create firewall rule to block website for all IPs except excluded ones
            $website = $validated['website'];
            $excludedIps = $validated['excluded_ips'] ?? [];

            // Add rule to block the website
            $ruleData = [
                'chain' => 'forward',
                'action' => 'reject',
                'content' => $website,
                'comment' => 'website-block:' . $website . ':' . implode(',', $excludedIps),
            ];

            // If there are excluded IPs, we need to add an accept rule first
            if (!empty($excludedIps)) {
                foreach ($excludedIps as $ip) {
                    $acceptRule = [
                        'chain' => 'forward',
                        'action' => 'accept',
                        'src-address' => $ip,
                        'content' => $website,
                        'comment' => 'website-block-exception:' . $website . ':' . $ip,
                    ];
                    $mikrotik->addFirewallRule($acceptRule);
                }
            }

            $result = $mikrotik->addFirewallRule($ruleData);

            if ($result['success']) {
                return redirect()->back()->with('success', 'Website block rule added successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to add website block rule']);
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }

    public function update(Request $request, string $id)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        $validated = $request->validate([
            'website' => ['required', 'string'],
            'excluded_ips' => ['nullable', 'array'],
            'excluded_ips.*' => ['ip'],
        ]);

        try {
            // Decode the ID in case it's URL encoded
            $decodedId = urldecode($id);
            
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            
            // Get the current rule
            $rulesResult = $mikrotik->getFirewallRules();
            $currentRule = null;
            
            if ($rulesResult['success']) {
                foreach ($rulesResult['data'] as $rule) {
                    if ($rule['.id'] === $decodedId) {
                        $currentRule = $rule;
                        break;
                    }
                }
            }

            if (!$currentRule) {
                return redirect()->back()->withErrors(['error' => 'Rule not found']);
            }

            $website = $validated['website'];
            $newExcludedIps = $validated['excluded_ips'] ?? [];

            // Parse current excluded IPs
            $comment = $currentRule['comment'] ?? '';
            $parts = explode(':', $comment);
            $oldExcludedIps = isset($parts[2]) ? explode(',', $parts[2]) : [];
            $oldExcludedIps = array_filter($oldExcludedIps);

            // Delete old exception rules
            if ($rulesResult['success']) {
                foreach ($rulesResult['data'] as $rule) {
                    if (isset($rule['comment']) && 
                        str_starts_with($rule['comment'], 'website-block-exception:' . $website)) {
                        $mikrotik->deleteFirewallRule($rule['.id']);
                    }
                }
            }

            // Add new exception rules
            if (!empty($newExcludedIps)) {
                foreach ($newExcludedIps as $ip) {
                    $acceptRule = [
                        'chain' => 'forward',
                        'action' => 'accept',
                        'src-address' => $ip,
                        'content' => $website,
                        'comment' => 'website-block-exception:' . $website . ':' . $ip,
                    ];
                    $mikrotik->addFirewallRule($acceptRule);
                }
            }

            // Update main rule comment
            $newComment = 'website-block:' . $website . ':' . implode(',', $newExcludedIps);
            $result = $mikrotik->updateFirewallRule($decodedId, ['comment' => $newComment]);

            if ($result['success']) {
                return redirect()->back()->with('success', 'Website block rule updated successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to update website block rule']);
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }

    public function destroy(string $id)
    {
        $routerId = session('selected_router_id');

        if (!$routerId) {
            return redirect()->back()->withErrors(['error' => 'Please select a router first']);
        }

        $router = Router::find($routerId);

        if (!$router) {
            return redirect()->back()->withErrors(['error' => 'Selected router not found']);
        }

        try {
            // Decode the ID in case it's URL encoded
            $decodedId = urldecode($id);
            
            // Use persistent connection
            $mikrotik = \App\Services\MikrotikConnectionManager::getConnection($router);
            
            // Get the rule to find related exception rules
            $rulesResult = $mikrotik->getFirewallRules();
            $ruleToDelete = null;
            
            if ($rulesResult['success']) {
                foreach ($rulesResult['data'] as $rule) {
                    if ($rule['.id'] === $decodedId) {
                        $ruleToDelete = $rule;
                        break;
                    }
                }
            }

            // Delete exception rules first
            if ($ruleToDelete && isset($ruleToDelete['comment'])) {
                $comment = $ruleToDelete['comment'];
                if (str_starts_with($comment, 'website-block:')) {
                    $website = explode(':', $comment)[1] ?? '';
                    
                    // Find and delete all exception rules for this website
                    if ($rulesResult['success']) {
                        foreach ($rulesResult['data'] as $rule) {
                            if (isset($rule['comment']) && 
                                str_starts_with($rule['comment'], 'website-block-exception:' . $website)) {
                                $mikrotik->deleteFirewallRule($rule['.id']);
                            }
                        }
                    }
                }
            }

            // Delete the main block rule
            $result = $mikrotik->deleteFirewallRule($decodedId);

            if ($result['success']) {
                return redirect()->back()->with('success', 'Website block rule deleted successfully');
            }

            return redirect()->back()->withErrors(['error' => $result['message'] ?? 'Failed to delete website block rule']);
        } catch (\Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Connection error: ' . $e->getMessage()]);
        }
    }
}
