<?php

namespace App\Models;

use App\Enums\StatutNotification;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    use HasFactory;

    /**
     * Le nom de la table associée au modèle.
     *
     * @var string
     */
    protected $table = 'notifications';

    /**
     * Les attributs qui peuvent être assignés en masse.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'numero_notification',
        'partie_concernee',
        'ordonnance_ou_arret',
        'adresse',
        'url_fichier_notification',
        'statut_notification',
        'dossier_pil_id',
    ];

    /**
     * Les attributs avec casting de type.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'statut_notification' => StatutNotification::class,
    ];

    /**
     * Récupérer le dossier PIL associé à cette notification.
     */
    public function dossierPIL()
    {
        return $this->belongsTo(DossierPIL::class, 'dossier_pil_id');
    }

    /**
     * Récupérer tous les bordereaux associés à cette notification via la table pivot.
     */
    public function bordereaux()
    {
        return $this->belongsToMany(
            BordereauEnvoi::class,
            'notification_bordereau_envoi',
            'notification_id',
            'bordereau_envoi_id'
        )->withTimestamps();
    }
}
