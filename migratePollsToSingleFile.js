const fs = require('fs');
const path = require('path');

// Script de migration des sondages individuels vers le fichier centralisé
async function migratePollsToSingleFile() {
    const pollsDir = path.join(__dirname, '../db/polls');
    const pollsFile = path.join(pollsDir, 'polls.json');
    
    console.log('🔄 Début de la migration des sondages...');
    
    // Charger le fichier centralisé existant ou créer une structure vide
    let centralizedData = { polls: {} };
    if (fs.existsSync(pollsFile)) {
        try {
            const data = fs.readFileSync(pollsFile, 'utf8');
            centralizedData = JSON.parse(data);
        } catch (error) {
            console.error('Erreur lors du chargement du fichier centralisé:', error);
            centralizedData = { polls: {} };
        }
    }
    
    // Lire tous les fichiers du dossier polls
    const files = fs.readdirSync(pollsDir);
    const pollFiles = files.filter(file => 
        file.endsWith('.json') && 
        file !== 'polls.json' && 
        file !== 'exemple.json' &&
        /^\d+\.json$/.test(file) // Fichiers avec des noms numériques (timestamps)
    );
    
    let migratedCount = 0;
    let errorCount = 0;
    
    for (const file of pollFiles) {
        try {
            const filePath = path.join(pollsDir, file);
            const pollData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            
            // Ajouter le sondage au fichier centralisé
            centralizedData.polls[pollData.pollId] = pollData;
            
            console.log(`✅ Migré: ${file} (ID: ${pollData.pollId})`);
            migratedCount++;
            
            // Supprimer le fichier individuel après migration réussie
            fs.unlinkSync(filePath);
            console.log(`🗑️ Supprimé: ${file}`);
            
        } catch (error) {
            console.error(`❌ Erreur lors de la migration de ${file}:`, error);
            errorCount++;
        }
    }
    
    // Sauvegarder le fichier centralisé
    try {
        fs.writeFileSync(pollsFile, JSON.stringify(centralizedData, null, 2));
        console.log('💾 Fichier centralisé sauvegardé avec succès');
    } catch (error) {
        console.error('❌ Erreur lors de la sauvegarde du fichier centralisé:', error);
        return;
    }
    
    console.log('\n📊 Résumé de la migration:');
    console.log(`✅ Sondages migrés: ${migratedCount}`);
    console.log(`❌ Erreurs: ${errorCount}`);
    console.log(`📁 Total de sondages dans le fichier centralisé: ${Object.keys(centralizedData.polls).length}`);
    
    if (migratedCount > 0) {
        console.log('\n🎉 Migration terminée avec succès!');
        console.log('Les anciens fichiers individuels ont été supprimés.');
    } else {
        console.log('\n📝 Aucun fichier de sondage individuel trouvé à migrer.');
    }
}

// Exécuter la migration si le script est appelé directement
if (require.main === module) {
    migratePollsToSingleFile().catch(console.error);
}

module.exports = { migratePollsToSingleFile };