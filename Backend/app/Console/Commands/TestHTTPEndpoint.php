<?php

namespace App\Console\Commands;

use App\Models\Utilisateur;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Tymon\JWTAuth\Facades\JWTAuth;

class TestHTTPEndpoint extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'test:http-endpoint';

    /**
     * The description of the console command.
     *
     * @var string
     */
    protected $description = 'Test the HTTP API endpoint for dossiers-pil with caching and filtering';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("\n=== TEST HTTP ENDPOINT WITH CACHE ===\n");

        // Get a Greffier user
        $user = Utilisateur::where('role', 'Greffier')->first();

        if (!$user) {
            $this->error("❌ No Greffier user found in database");
            $this->info("Please create a test user with role 'Greffier' first");
            return;
        }

        // Generate JWT token
        $token = JWTAuth::fromUser($user);
        $this->info("✅ Generated JWT token for user: {$user->email}");

        $baseUrl = config('app.url', 'http://localhost:8000');
        $apiUrl = "{$baseUrl}/api/dossiers-pil";

        $headers = [
            'Authorization' => "Bearer {$token}",
            'Accept' => 'application/json',
        ];

        // Test 1: All dossiers (no type)
        $this->info("\n📋 Test 1: No type parameter - should return ALL 14 dossiers");
        try {
            $response = Http::withHeaders($headers)
                ->get("{$apiUrl}?page=1&per_page=100");

            $data = $response->json();
            $total = $data['pagination']['total'] ?? 'unknown';
            $count = count($data['data'] ?? []);
            $this->line("   Result: {$count} items | Total: {$total}");

            if ($total == 14) {
                $this->info("   ✅ Correct: returns all 14 dossiers");
            }
        } catch (\Exception $e) {
            $this->error("   ❌ Error: " . $e->getMessage());
        }

        // Test 2: With pourvoi
        $this->info("\n📋 Test 2: type=pourvoi - should return 5 dossiers");
        try {
            $response = Http::withHeaders($headers)
                ->get("{$apiUrl}?page=1&per_page=100&type=pourvoi");

            $data = $response->json();
            $total = $data['pagination']['total'] ?? 'unknown';
            $count = count($data['data'] ?? []);
            $this->line("   Result: {$count} items | Total: {$total}");

            if ($total == 5) {
                $this->info("   ✅ Correct: returns 5 dossiers with pourvoi");
            } else {
                $this->warn("   ⚠️  Expected 5 but got {$total}");
            }
        } catch (\Exception $e) {
            $this->error("   ❌ Error: " . $e->getMessage());
        }

        // Test 3: Without pourvoi
        $this->info("\n📋 Test 3: type=without-pourvoi - should return 9 dossiers");
        try {
            $response = Http::withHeaders($headers)
                ->get("{$apiUrl}?page=1&per_page=100&type=without-pourvoi");

            $data = $response->json();
            $total = $data['pagination']['total'] ?? 'unknown';
            $count = count($data['data'] ?? []);
            $this->line("   Result: {$count} items | Total: {$total}");

            if ($total == 9) {
                $this->info("   ✅ CORRECT: returns 9 dossiers WITHOUT pourvoi");
            } else {
                $this->error("   ❌ ERROR: Expected 9 but got {$total}");
                $this->info("   First 5 items returned:");
                foreach (array_slice($data['data'] ?? [], 0, 5) as $item) {
                    $numero = $item['numero_dossier_pil'] ?? 'N/A';
                    $hasRef = !empty($item['requette_pourvoi']) ? 'HAS REF' : 'NO REF';
                    $this->line("     - {$numero} ({$hasRef})");
                }
            }
        } catch (\Exception $e) {
            $this->error("   ❌ Error: " . $e->getMessage());
        }

        // Test 4: Pagination with per_page=4
        $this->info("\n📋 Test 4: type=without-pourvoi with per_page=4");
        try {
            $response = Http::withHeaders($headers)
                ->get("{$apiUrl}?page=1&per_page=4&type=without-pourvoi");

            $data = $response->json();
            $total = $data['pagination']['total'] ?? 'unknown';
            $count = count($data['data'] ?? []);
            $lastPage = $data['pagination']['last_page'] ?? 'unknown';
            $this->line("   Page 1 Result: {$count} items | Total: {$total} | Last Page: {$lastPage}");

            if ($count == 4 && $total == 9 && $lastPage == 3) {
                $this->info("   ✅ CORRECT: pagination working (4 per page, 3 total pages for 9 items)");
            }

            // Show items
            $this->info("   Items on page 1:");
            foreach ($data['data'] ?? [] as $item) {
                $numero = $item['numero_dossier_pil'] ?? 'N/A';
                $this->line("     - {$numero}");
            }
        } catch (\Exception $e) {
            $this->error("   ❌ Error: " . $e->getMessage());
        }

        $this->info("\n=== END OF TEST ===\n");
    }
}
