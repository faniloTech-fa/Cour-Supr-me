<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BordereauEnvoi extends Model
{
    use HasFactory;

    /**
     * Le nom de la table associée au modèle.
     *
     * @var string
     */
    protected $table = 'bordereaux_envoi';

    /**
     * Les attributs qui peuvent être assignés en masse.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'numero_bordereau',
        'rang',
        'designation',
        'nombre',
        'observation',
        'est_signer_gec',
        'est_envoye_ppcs',
        'url_fichier_bordereau',
        'notification_id',
        'rapporteur_id',
        'dossier_pil_id',
    ];

    /**
     * Les attributs qui doivent être castés.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'est_signer_gec' => 'boolean',
        'est_envoye_ppcs' => 'boolean',
    ];

    /**
     * Récupérer le dossier PIL associé à ce bordereau.
     */
    public function dossierPIL()
    {
        return $this->belongsTo(DossierPIL::class, 'dossier_pil_id');
    }

    /**
     * Récupérer la notification associée à ce bordereau.
     */
    public function notification()
    {
        return $this->belongsTo(Notification::class, 'notification_id');
    }

    /**
     * Récupérer le rapporteur associé à ce bordereau.
     */
    public function rapporteur()
    {
        return $this->belongsTo(Rapporteur::class, 'rapporteur_id');
    }
}
