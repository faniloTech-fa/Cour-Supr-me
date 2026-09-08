<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Rapport extends Model
{
    use HasFactory;

    /**
     * Le nom de la table associée au modèle.
     *
     * @var string
     */
    protected $table = 'rapports';

    /**
     * Les attributs qui peuvent être assignés en masse.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'dossier_pil_id',
        'date_designation_rapporteur',
        'nom_rapporteur',
        'date_depot_rapporteur',
        'numero_depot_rapporteur',
        'url_fichier_rapport',
        'est_envoye_au_rapporteur',
    ];

    /**
     * Les attributs qui doivent être castés.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'date_designation_rapporteur' => 'datetime',
        'date_depot_rapporteur' => 'datetime',
        'est_envoye_au_rapporteur' => 'boolean',
    ];

    /**
     * Récupérer le dossier PIL associé.
     */
    public function dossierPIL()
    {
        return $this->belongsTo(DossierPIL::class, 'dossier_pil_id');
    }
}
