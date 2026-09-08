<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Reclamation extends Model
{
    use HasFactory;

    /**
     * Le nom de la table associée au modèle.
     *
     * @var string
     */
    protected $table = 'reclamations';

    /**
     * Les attributs qui peuvent être assignés en masse.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'numero_reclamation',
        'destinataire',
        'url_fichier_reclamation',
        'dossier_pil_id',
    ];

    /**
     * Récupérer le dossier PIL associé à cette réclamation.
     */
    public function dossierPIL()
    {
        return $this->belongsTo(DossierPIL::class, 'dossier_pil_id');
    }
}
