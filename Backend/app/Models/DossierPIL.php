<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DossierPIL extends Model
{
    use HasFactory;

    /**
     * Le nom de la table associée au modèle.
     *
     * @var string
     */
    protected $table = 'dossiers_pil';

    /**
     * Les attributs qui peuvent être assignés en masse.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'numero_dossier_pil',
        'demandeur',
        'nom_defendeurs',
        'domicile_defendeurs',
        'decision_attaquee',
        'juridiction_provenance',
        'observation',
        'url_fichiers_pil',
        'est_enroller',
        'user_id',
        'updated_by',
    ];

    /**
     * Les attributs qui doivent être castés.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'est_enroller' => 'boolean',
    ];

    /**
     * Récupérer l'utilisateur propriétaire de ce dossier.
     */
    public function utilisateur()
    {
        return $this->belongsTo(Utilisateur::class, 'user_id');
    }

    /**
     * Récupérer l'utilisateur qui a modifié ce dossier en dernier.
     */
    public function updater()
    {
        return $this->belongsTo(Utilisateur::class, 'updated_by');
    }

    /**
     * Récupérer tous les bordereau d'envoi associés à ce dossier.
     */
    public function bordereaux()
    {
        return $this->hasMany(BordereauEnvoi::class, 'dossier_pil_id');
    }

    /**
     * Récupérer toutes les réclamations associées à ce dossier.
     */
    public function reclamations()
    {
        return $this->hasMany(Reclamation::class, 'dossier_pil_id');
    }

    /**
     * Récupérer toutes les notifications associées à ce dossier.
     */
    public function notifications()
    {
        return $this->hasMany(Notification::class, 'dossier_pil_id');
    }

    /**
     * Récupérer la requête de pourvoi associée à ce dossier (le cas échéant).
     */
    public function requettePourvoi()
    {
        return $this->hasOne(RequettePourvoi::class, 'dossier_pil_id');
    }

    /**
     * Récupérer le mémoire ampliatif associé à ce dossier (le cas échéant).
     */
    public function memoireAmpliatif()
    {
        return $this->hasOne(MemoireAmpliatif::class, 'dossier_pil_id');
    }

    /**
     * Récupérer le mémoire de défense associé à ce dossier (le cas échéant).
     */
    public function memoireDefense()
    {
        return $this->hasOne(MemoireDefense::class, 'dossier_pil_id');
    }

    /**
     * Récupérer le rapport associé à ce dossier (le cas échéant).
     */
    public function rapport()
    {
        return $this->hasOne(Rapport::class, 'dossier_pil_id');
    }

    /**
     * Récupérer le dossier connexe associé à ce dossier (le cas échéant).
     */
    public function dossierConnexe()
    {
        return $this->hasOne(DossierConnexe::class, 'dossier_pil_id');
    }

    /**
     * Récupérer l'audience associée à ce dossier (le cas échéant).
     */
    public function audiance()
    {
        return $this->hasOne(Audiance::class, 'dossier_pil_id');
    }

    /**
     * Retourner les relations chargées dans la sérialisation JSON
     * Cette méthode garantit que les relations sont incluses même si elles sont null
     */
    public function toArray()
    {
        $array = parent::toArray();

        // Forcer l'inclusion des relations chargées
        $relations = [
            'requettePourvoi',
            'memoireAmpliatif',
            'memoireDefense',
            'rapport',
            'dossierConnexe',
            'audiance'
        ];

        foreach ($relations as $relation) {
            if ($this->relationLoaded($relation)) {
                $array[$relation] = $this->getAttribute($relation);
            }
        }

        return $array;
    }

    /**
     * Obtenir le type de complément associé à ce dossier (s'il existe).
     */
    public function getTypeComplementaire()
    {
        if ($this->requettePourvoi()->exists()) {
            return 'RequettePourvoi';
        }
        if ($this->memoireAmpliatif()->exists()) {
            return 'MemoireAmpliatif';
        }
        if ($this->memoireDefense()->exists()) {
            return 'MemoireDefense';
        }
        if ($this->rapport()->exists()) {
            return 'Rapport';
        }
        if ($this->dossierConnexe()->exists()) {
            return 'DossierConnexe';
        }
        if ($this->audiance()->exists()) {
            return 'Audiance';
        }
        return null;
    }
}
