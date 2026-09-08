<?php

namespace Database\Seeders;

use App\Enums\RoleUtilisateur;
use App\Models\Utilisateur;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UtilisateurSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Données de test pour utilisateurs
        // Les images sont stockées dans storage/app/public/profiles/
        // Accessibles via /storage/profiles/{filename}
        $utilisateurs = [
            [
                'nom' => 'john_doe',
                'role' => RoleUtilisateur::GREFFIER,
                'password' => 'SecurePass123!',
                'est_admin' => false,
                'url_photo_profile' => '/storage/profiles/john_doe.jpg',
            ],
            [
                'nom' => 'marie_bernard',
                'role' => RoleUtilisateur::GREFFIER_EN_CHEF,
                'password' => 'SecurePass123!',
                'est_admin' => true,
                'url_photo_profile' => '/storage/profiles/marie_bernard.jpg',
            ],
            [
                'nom' => 'jean_dupont',
                'role' => RoleUtilisateur::PPCS,
                'password' => 'SecurePass123!',
                'est_admin' => false,
                'url_photo_profile' => '/storage/profiles/jean_dupont.jpg',
            ],
            [
                'nom' => 'sophie_martin',
                'role' => RoleUtilisateur::RAPPORTEUR,
                'password' => 'SecurePass123!',
                'est_admin' => false,
                'url_photo_profile' => '/storage/profiles/sophie_martin.jpg',
            ],
            [
                'nom' => 'pierre_durand',
                'role' => RoleUtilisateur::GREFFIER,
                'password' => 'SecurePass123!',
                'est_admin' => false,
                'url_photo_profile' => '/storage/profiles/pierre_durand.jpg',
            ],
            [
                'nom' => 'claire_lefebvre',
                'role' => RoleUtilisateur::RAPPORTEUR,
                'password' => 'SecurePass123!',
                'est_admin' => false,
                'url_photo_profile' => '/storage/profiles/claire_lefebvre.jpg',
            ],
            [
                'nom' => 'luc_moreau',
                'role' => RoleUtilisateur::PPCS,
                'password' => 'SecurePass123!',
                'est_admin' => false,
                'url_photo_profile' => '/storage/profiles/luc_moreau.jpg',
            ],
        ];

        // Créer les utilisateurs
        foreach ($utilisateurs as $utilisateur) {
            Utilisateur::create([
                'nom' => $utilisateur['nom'],
                'role' => $utilisateur['role'],
                'password' => Hash::make($utilisateur['password']),
                'est_admin' => $utilisateur['est_admin'],
                'url_photo_profile' => $utilisateur['url_photo_profile'],
            ]);
        }

        $this->command->info('✅ ' . count($utilisateurs) . ' utilisateurs de test créés avec succès!');
        $this->command->info('');
        $this->command->info('Utilisateurs créés:');
        $this->command->table(
            ['Nom', 'Rôle', 'Admin', 'Password'],
            array_map(fn($u) => [$u['nom'], $u['role']->value, $u['est_admin'] ? 'Oui' : 'Non', 'SecurePass123!'], $utilisateurs)
        );
    }
}
