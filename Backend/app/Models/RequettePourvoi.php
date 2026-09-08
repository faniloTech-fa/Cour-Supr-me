<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RequettePourvoi extends Model
{
    use HasFactory;

    /**
     * Le nom de la table associée au modèle.
     *
     * @var string
     */
    protected $table = 'requettes_pourvoi';

    /**
     * Les attributs qui peuvent être assignés en masse.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'dossier_pil_id',
        'date_depot_pourvoi',
        'ref_notification_pourvoi',
    ];

    /**
     * Les attributs qui doivent être castés.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'date_depot_pourvoi' => 'datetime',
    ];

    /**
     * Récupérer le dossier PIL associé.
     */
    public function dossierPIL()
    {
        return $this->belongsTo(DossierPIL::class, 'dossier_pil_id');
    }
}
