# Dashboard de Monitoring TP6 - Documentation Technique

## Table des Matières

1. [Introduction](#introduction)
2. [Prérequis](#prérequis)
3. [Installation et Démarrage](#installation-et-démarrage)
4. [Fonctionnalités Implémentées](#fonctionnalités-implémentées)
5. [Guide d'Utilisation](#guide-dutilisation)
6. [Configuration](#configuration)

## Introduction

Ce projet constitue le Travail Pratique n°6 portant sur le développement d'un tableau de bord de monitoring en temps réel. L'objectif pédagogique principal est d'acquérir des compétences en observabilité et en monitoring dans le contexte du DevOps moderne.

### Objectifs Pédagogiques

- Maîtriser l'interrogation d'API système (Docker Engine API)
- Implémenter le calcul de métriques de performance
- Développer une application full-stack avec séparation des préoccupations
- Mettre en œuvre des principes d'architecture microservices
- Appliquer des techniques de conteneurisation avec Docker

## Prérequis

### Environnement de Développement

- Docker Desktop (version 20.10 ou supérieure)
- Docker Compose (version 2.0 ou supérieure)
- Go 1.24+ (pour développement local backend)
- Node.js 20+ et npm (pour développement local frontend)

### Système d'Exploitation

- Windows 10/11 avec WSL 2
- Linux (kernel 3.10+)
- macOS 10.15+

## Installation et Démarrage

### Déploiement avec Docker Compose

Cette méthode permet un déploiement rapide de l'application complète :

```bash
# Depuis le répertoire racine du projet
docker-compose up -d
```

**Points d'accès après démarrage :**
- Interface utilisateur : http://localhost:3000
- API Backend : http://localhost:8080
- Identifiants par défaut : `admin` / `admin`

## Fonctionnalités Implémentées

### Composants Backend

**Authentification**
- Système d'authentification par token Bearer
- Validation des credentials via variables d'environnement
- Middleware de protection des endpoints

**Monitoring Docker**
- Interrogation de l'API Docker Engine via SDK officiel
- Récupération de la liste des conteneurs (actifs et arrêtés)
- Calcul des métriques CPU selon la formule officielle Docker
- Calcul du pourcentage d'utilisation mémoire

**Monitoring Processus Système**
- Enumération des processus via gopsutil
- Récupération des métriques CPU et mémoire par processus
- Support multi-plateforme (Windows, Linux, macOS)

**API REST**
- Endpoint `/api/login` : Authentification
- Endpoint `/api/entities` : Liste des entités monitorables
- Endpoint `/api/metrics` : Récupération des métriques en temps réel
- Endpoint `/api/health` : Vérification de l'état du service

### Composants Frontend

**Interface Utilisateur**
- Page d'authentification avec formulaire sécurisé
- Dashboard avec architecture Master-Detail
- Sidebar de navigation pour la sélection d'entités
- Zone de contenu principal pour l'affichage des métriques

**Visualisation des Données**
- Graphiques de séries temporelles en SVG
- Affichage simultané des métriques CPU et mémoire
- Lignes de seuil configurables sur les graphiques
- Indicateurs de statut colorés (OK, Warning, Critical)

**Gestion d'État**
- Context API pour l'état global de l'application
- Pattern useReducer pour la logique complexe
- Polling automatique toutes les 5 secondes
- Gestion des états de chargement et d'erreur

**Alertes et Seuils**
- Configuration des seuils d'alerte via interface
- Seuils Warning et Critical pour CPU et mémoire
- Mise à jour dynamique des statuts
- Persistance des seuils par entité

## Guide d'Utilisation

### 1. Authentification

Accédez à l'interface web et utilisez les identifiants par défaut :
- Nom d'utilisateur : `admin`
- Mot de passe : `admin`

**Note :** Ces identifiants peuvent être modifiés via les variables d'environnement `TP6_USER` et `TP6_PASS`.

### 2. Sélection d'une Entité

Deux types d'entités sont disponibles dans la sidebar :

**Conteneurs Docker**
- Liste de tous les conteneurs présents sur l'hôte
- Identifiés par leur nom ou ID court

**Processus Système**
- Liste des processus actifs du système d'exploitation
- Identifiés par leur nom et PID

Cliquez sur une entité pour afficher ses métriques.

### 3. Visualisation des Métriques

Le graphique de séries temporelles affiche :
- **Ligne verte** : Pourcentage d'utilisation CPU
- **Ligne bleue** : Pourcentage d'utilisation mémoire
- **Lignes pointillées** : Seuils d'alerte configurés

Les statuts sont codés par couleur :
- **Vert** : Fonctionnement normal
- **Jaune** : Seuil d'avertissement dépassé
- **Rouge** : Seuil critique dépassé

### 4. Configuration des Seuils

Le formulaire de configuration permet de définir quatre seuils :
- Seuil d'avertissement CPU (%)
- Seuil critique CPU (%)
- Seuil d'avertissement mémoire (%)
- Seuil critique mémoire (%)

Les modifications sont appliquées immédiatement sur les graphiques et les statuts.

## Configuration

### Variables d'Environnement Backend

| Variable | Description | Valeur par Défaut |
|----------|-------------|-------------------|
| `PORT` | Port d'écoute du serveur | 8080 |
| `TP6_USER` | Nom d'utilisateur administrateur | admin |
| `TP6_PASS` | Mot de passe administrateur | admin |

### Variables d'Environnement Frontend

| Variable | Description | Valeur par Défaut |
|----------|-------------|-------------------|
| `VITE_API_URL` | URL de l'API backend | http://localhost:8080 |