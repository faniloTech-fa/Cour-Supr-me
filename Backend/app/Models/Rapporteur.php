<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Rapporteur extends Model
{
    use HasFactory;

    /**
     * Le nom de la table associée au modèle.
     *
     * @var string
     */
    protected $table = 'rapporteurs';

    /**
     * Les attributs qui peuvent être assignés en masse.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'nom_rapporteur',
        'nom_designateur',
        'photo_rapporteur',
        'im_rapporteur',
    ];

    /**
     * Récupérer les bordereau d'envoi assignés à ce rapporteur.
     */
    public function bordereaux()
    {
        return $this->hasMany(BordereauEnvoi::class, 'rapporteur_id');
    }
}
