<?php

namespace App\Services;

use App\Models\Router;
use GuzzleHttp\Client;
use GuzzleHttp\Exception\GuzzleException;
use Illuminate\Support\Facades\Log;

class MikrotikRest
{
    protected Client $client;
    protected string $baseUrl;
    protected string $username;
    protected string $password;
    protected ?Router $router;

    public function __construct(?Router $router = null)
    {
        $this->router = $router;

        if ($router) {
            // Use router from database
            $this->baseUrl = $router->rest_url;
            $this->username = $router->username;
            $this->password = $router->password;
            $verifySSL = $router->verify_ssl;
            $timeout = 10;
            
            Log::info("MikrotikRest initialized for router {$router->id}", [
                'base_url' => $this->baseUrl,
                'username' => $this->username,
                'verify_ssl' => $verifySSL,
            ]);
        } else {
            // Fallback to config (for backward compatibility)
            $this->baseUrl = config('mikrotik.host') . '/rest';
            $this->username = config('mikrotik.username');
            $this->password = config('mikrotik.password');
            $verifySSL = config('mikrotik.verify_ssl');
            $timeout = 10;
        }

        $this->client = new Client([
            'base_uri' => $this->baseUrl,
            'timeout' => $timeout,
            'connect_timeout' => 5,
            'verify' => $verifySSL,
            'auth' => [$this->username, $this->password, 'basic'],
            'headers' => [
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
            ],
            'http_errors' => false,
            'allow_redirects' => true,
        ]);
    }

    /**
     * Set router dynamically
     */
    public function setRouter(Router $router): self
    {
        return new self($router);
    }

    /**
     * GET request to Mikrotik REST API
     */
    public function get(string $endpoint, array $query = []): array
    {
        try {
            // Prepend /rest to endpoint
            $fullEndpoint = '/rest' . $endpoint;
            
            Log::info("Mikrotik REST GET: {$this->baseUrl}{$fullEndpoint}", [
                'username' => $this->username,
                'query' => $query,
            ]);
            
            $response = $this->client->get($fullEndpoint, [
                'query' => $query,
            ]);

            $statusCode = $response->getStatusCode();
            $body = $response->getBody()->getContents();
            
            Log::info("Mikrotik REST Response: Status {$statusCode}", [
                'body_length' => strlen($body),
            ]);

            // Check if response is successful (2xx status codes)
            if ($statusCode >= 200 && $statusCode < 300) {
                $data = json_decode($body, true);
                
                return [
                    'success' => true,
                    'data' => $data,
                    'status' => $statusCode,
                ];
            } else {
                Log::error("Mikrotik REST Error: Status {$statusCode}", [
                    'body' => substr($body, 0, 200),
                ]);
                
                return [
                    'success' => false,
                    'message' => "HTTP {$statusCode}: " . substr($body, 0, 200),
                    'status' => $statusCode,
                ];
            }
        } catch (GuzzleException $e) {
            Log::error('Mikrotik GET Error: ' . $e->getMessage(), [
                'url' => $this->baseUrl . '/rest' . $endpoint,
                'exception' => get_class($e),
            ]);
            return $this->handleError($e);
        }
    }

    /**
     * POST request to Mikrotik REST API
     * Note: Mikrotik REST API uses PUT for adding new items, not POST
     */
    public function post(string $endpoint, array $data = []): array
    {
        // Mikrotik REST API uses PUT for adding items
        return $this->put($endpoint, $data);
    }

    /**
     * PUT request to Mikrotik REST API (used for adding new items)
     */
    public function put(string $endpoint, array $data = []): array
    {
        try {
            // Prepend /rest to endpoint
            $fullEndpoint = '/rest' . $endpoint;
            
            $response = $this->client->put($fullEndpoint, [
                'json' => $data,
            ]);

            $statusCode = $response->getStatusCode();
            $body = $response->getBody()->getContents();

            if ($statusCode >= 200 && $statusCode < 300) {
                return [
                    'success' => true,
                    'data' => json_decode($body, true),
                    'status' => $statusCode,
                ];
            } else {
                Log::error("Mikrotik REST PUT Error: Status {$statusCode}", [
                    'endpoint' => $fullEndpoint,
                    'body' => substr($body, 0, 200),
                ]);
                
                return [
                    'success' => false,
                    'message' => "HTTP {$statusCode}: " . substr($body, 0, 200),
                    'status' => $statusCode,
                ];
            }
        } catch (GuzzleException $e) {
            Log::error('Mikrotik PUT Error: ' . $e->getMessage());
            return $this->handleError($e);
        }
    }

    /**
     * PATCH request to Mikrotik REST API
     */
    public function patch(string $endpoint, array $data = []): array
    {
        try {
            // Prepend /rest to endpoint
            $fullEndpoint = '/rest' . $endpoint;
            
            $response = $this->client->patch($fullEndpoint, [
                'json' => $data,
            ]);

            $statusCode = $response->getStatusCode();
            $body = $response->getBody()->getContents();

            if ($statusCode >= 200 && $statusCode < 300) {
                return [
                    'success' => true,
                    'data' => json_decode($body, true),
                    'status' => $statusCode,
                ];
            } else {
                return [
                    'success' => false,
                    'message' => "HTTP {$statusCode}: " . substr($body, 0, 200),
                    'status' => $statusCode,
                ];
            }
        } catch (GuzzleException $e) {
            Log::error('Mikrotik PATCH Error: ' . $e->getMessage());
            return $this->handleError($e);
        }
    }

    /**
     * DELETE request to Mikrotik REST API
     */
    public function delete(string $endpoint): array
    {
        try {
            // Prepend /rest to endpoint
            $fullEndpoint = '/rest' . $endpoint;
            
            $response = $this->client->delete($fullEndpoint);

            $statusCode = $response->getStatusCode();
            $body = $response->getBody()->getContents();

            if ($statusCode >= 200 && $statusCode < 300) {
                return [
                    'success' => true,
                    'data' => json_decode($body, true) ?? [],
                    'status' => $statusCode,
                ];
            } else {
                return [
                    'success' => false,
                    'message' => "HTTP {$statusCode}: " . substr($body, 0, 200),
                    'status' => $statusCode,
                ];
            }
        } catch (GuzzleException $e) {
            Log::error('Mikrotik DELETE Error: ' . $e->getMessage());
            return $this->handleError($e);
        }
    }

    /**
     * Handle Guzzle exceptions
     */
    protected function handleError(GuzzleException $e): array
    {
        $statusCode = 500;
        $message = $e->getMessage();

        // Simplify timeout errors
        if (strpos($message, 'cURL error 28') !== false || strpos($message, 'timed out') !== false) {
            $message = 'Connection timeout. Please check: 1) Mikrotik is online, 2) REST API service is enabled, 3) Firewall allows connection from this server';
        }

        if (method_exists($e, 'getResponse') && $e->getResponse()) {
            $statusCode = $e->getResponse()->getStatusCode();
            $body = $e->getResponse()->getBody()->getContents();
            
            $decoded = json_decode($body, true);
            if ($decoded && isset($decoded['message'])) {
                $message = $decoded['message'];
            } elseif ($decoded && isset($decoded['error'])) {
                $message = $decoded['error'];
            }
        }

        return [
            'success' => false,
            'message' => $message,
            'status' => $statusCode,
        ];
    }
}
