<?php

return [
    'host' => env('MK_HOST', 'https://localhost'),
    'username' => env('MK_USER', 'admin'),
    'password' => env('MK_PASS', ''),
    'verify_ssl' => env('MK_VERIFY_SSL', true),
    'timeout' => env('MK_TIMEOUT', 60), // Increased default timeout to 60 seconds
];
