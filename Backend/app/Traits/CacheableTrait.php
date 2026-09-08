<?php

namespace App\Traits;

use Illuminate\Support\Facades\Cache;

/**
 * Trait CacheableTrait
 *
 * Centralise la logique de caching Redis pour tous les endpoints
 * Fournit des méthodes communes pour mémoriser, oublier et invalider les caches
 */
trait CacheableTrait
{
    /**
     * Générer une clé de cache standardisée
     *
     * @param string $resource Le nom de la ressource (utilisateurs, dossiers, etc)
     * @param string|int|null $id Identifiant optionnel de la ressource
     * @param array $params Paramètres supplémentaires (pagination, filtres)
     * @return string La clé de cache
     */
    protected function getCacheKey(string $resource, string|int|null $id = null, array $params = []): string
    {
        $key = $resource;

        if ($id) {
            $key .= "_{$id}";
        }

        if (!empty($params)) {
            $paramHash = md5(json_encode($params));
            $key .= "_{$paramHash}";
        }

        return "cache_{$key}";
    }

    /**
     * Mémoriser une valeur avec cache Redis
     *
     * @param string $cacheKey La clé du cache
     * @param int $ttl Time to live en secondes
     * @param callable $callback Fonction qui récupère les données
     * @return mixed Les données mises en cache ou du callback
     */
    protected function remember(string $cacheKey, int $ttl, callable $callback): mixed
    {
        return Cache::remember($cacheKey, $ttl, $callback);
    }

    /**
     * Oublier une clé de cache spécifique
     *
     * @param string $cacheKey La clé à oublier
     * @return bool
     */
    protected function forgetCache(string $cacheKey): bool
    {
        return Cache::forget($cacheKey);
    }

    /**
     * Oublier toutes les clés de cache liées à une ressource
     * Utile pour invalider le cache d'une collection après une modification
     * Fonctionne avec tous les drivers (Redis, File, Memory, etc.)
     *
     * @param string $resource Le nom de la ressource
     * @return int Nombre de clés supprimées
     */
    protected function forgetResourceCache(string $resource): int
    {
        $pattern = "cache_{$resource}_";
        $count = 0;
        $prefix = config('cache.prefix');
        $cachePrefix = $prefix ? "{$prefix}:" : '';

        try {
            $driver = config('cache.default');

            // Si c'est Redis
            if ($driver === 'redis') {
                try {
                    $redisPattern = "{$cachePrefix}{$pattern}*";
                    $keys = Cache::getStore()->getRedis()->keys($redisPattern);

                    if (!empty($keys)) {
                        foreach ($keys as $key) {
                            // Supprimer le préfixe Redis s'il existe
                            $keyToForgot = str_replace($cachePrefix, '', $key);
                            if (Cache::forget($keyToForgot)) {
                                $count++;
                            }
                        }
                    }
                } catch (\Exception $e) {
                    \Log::warning("Redis cache clearing failed for pattern {$pattern}", ['error' => $e->getMessage()]);
                }
            }
            // Si c'est le file driver
            elseif ($driver === 'file') {
                try {
                    $cachePath = storage_path('framework/cache/data');

                    if (is_dir($cachePath)) {
                        $files = scandir($cachePath);

                        foreach ($files as $file) {
                            if ($file === '.' || $file === '..' || !is_file($cachePath . '/' . $file)) {
                                continue;
                            }

                            $filePath = $cachePath . '/' . $file;

                            // Le nom du fichier est généralement base64 de la clé
                            // Essayer de décoder et vérifier si c'est notre ressource
                            try {
                                $decodedKey = base64_decode($file, true);
                                if ($decodedKey !== false && strpos($decodedKey, $pattern) === 0) {
                                    if (unlink($filePath)) {
                                        $count++;
                                    }
                                }
                            } catch (\Throwable $e) {
                                // Ignorer les fichiers qu'on ne peut pas décoder
                            }
                        }
                    }
                } catch (\Exception $e) {
                    \Log::warning("File cache clearing failed for resource {$resource}", ['error' => $e->getMessage()]);
                }
            }
            // Pour Array driver (souvenirs en mémoire)
            elseif ($driver === 'array') {
                // Le array driver est en mémoire seulement, pas persistant
                // Donc pas besoin de faire rien
            }

        } catch (\Exception $e) {
            \Log::error("Error clearing resource cache for {$resource}", [
                'pattern' => $pattern,
                'error' => $e->getMessage(),
            ]);
        }

        if ($count > 0) {
            \Log::info("✅ Cache cleared for resource '{$resource}': {$count} entries removed");
        }

        return $count;
    }

    /**
     * TTL Standard pour différents types de requêtes
     */
    protected function getTTL(string $type = 'default'): int
    {
        $ttls = [
            'profile'      => 3600,   // 1 heure - Les données de profil changent rarement
            'list'         => 600,    // 10 minutes - Les listes changent plus souvent
            'detail'       => 1800,   // 30 minutes - Un détail spécifique
            'stats'        => 300,    // 5 minutes - Les stats doivent être fraîches
            'search'       => 300,    // 5 minutes - Les résultats de recherche
            'default'      => 600,    // 10 minutes - Par défaut
        ];

        return $ttls[$type] ?? $ttls['default'];
    }
}
