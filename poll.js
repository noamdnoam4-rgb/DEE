const { ApplicationCommandType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ApplicationCommandOptionType, InteractionContextType } = require('discord.js');
const fs = require('fs');
const path = require('path');

// Chemin vers le fichier centralisé des sondages
const POLLS_FILE = path.join(__dirname, '../../../db/polls/polls.json');

// Fonctions pour gérer le stockage centralisé
function loadPolls() {
    try {
        if (!fs.existsSync(POLLS_FILE)) {
            return { polls: {} };
        }
        const data = fs.readFileSync(POLLS_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Erreur lors du chargement des sondages:', error);
        return { polls: {} };
    }
}

function savePolls(pollsData) {
    try {
        fs.writeFileSync(POLLS_FILE, JSON.stringify(pollsData, null, 2));
        return true;
    } catch (error) {
        console.error('Erreur lors de la sauvegarde des sondages:', error);
        return false;
    }
}

function savePoll(pollData) {
    const pollsData = loadPolls();
    pollsData.polls[pollData.pollId] = pollData;
    return savePolls(pollsData);
}

function loadPoll(pollId) {
    const pollsData = loadPolls();
    return pollsData.polls[pollId] || null;
}

function deletePoll(pollId) {
    const pollsData = loadPolls();
    if (pollsData.polls[pollId]) {
        delete pollsData.polls[pollId];
        return savePolls(pollsData);
    }
    return false;
}

// Fonction pour nettoyer les sondages terminés ou inaccessibles
async function cleanupPolls(client) {
    try {
        const pollsData = loadPolls();
        const pollsToDelete = [];
        let cleanupCount = 0;

        for (const [pollId, pollData] of Object.entries(pollsData.polls)) {
            let shouldDelete = false;

            // Supprimer les sondages terminés depuis plus de 7 jours
            if (pollData.status === 'ended') {
                const endDate = new Date(pollData.endsAt || pollData.lastRefresh);
                const daysSinceEnd = (Date.now() - endDate.getTime()) / (1000 * 60 * 60 * 24);
                if (daysSinceEnd > 7) {
                    shouldDelete = true;
                    console.log(`Nettoyage: Sondage ${pollId} terminé depuis ${Math.floor(daysSinceEnd)} jours`);
                }
            }

            // Vérifier si le canal/message existe encore
            if (!shouldDelete && client) {
                try {
                    const channel = client.channels.cache.get(pollData.channelId);
                    if (!channel) {
                        shouldDelete = true;
                        console.log(`Nettoyage: Canal introuvable pour le sondage ${pollId}`);
                    } else {
                        // Vérifier si le message existe encore
                        const message = await channel.messages.fetch(pollData.messageId).catch(() => null);
                        if (!message) {
                            shouldDelete = true;
                            console.log(`Nettoyage: Message introuvable pour le sondage ${pollId}`);
                        }
                    }
                } catch (error) {
                    // Si on ne peut pas vérifier, on garde le sondage pour éviter les suppressions accidentelles
                    console.log(`Impossible de vérifier le sondage ${pollId}:`, error.message);
                }
            }

            if (shouldDelete) {
                pollsToDelete.push(pollId);
            }
        }

        // Supprimer les sondages identifiés
        for (const pollId of pollsToDelete) {
            delete pollsData.polls[pollId];
            cleanupCount++;
        }

        if (cleanupCount > 0) {
            savePolls(pollsData);
            console.log(`Nettoyage terminé: ${cleanupCount} sondage(s) supprimé(s)`);
        }

        return cleanupCount;
    } catch (error) {
        console.error('Erreur lors du nettoyage des sondages:', error);
        return 0;
    }
}

function getAllPolls() {
    const pollsData = loadPolls();
    return Object.values(pollsData.polls);
}

// Fonction pour parser les durées (ex: 30s, 5m, 1d)
function parseDuration(durationStr) {
    if (!durationStr || durationStr === '0') return 0;
    
    const match = durationStr.match(/^(\d+)([smd])$/i);
    if (!match) {
        // Si ce n'est pas au bon format, essayer de parser comme un nombre (minutes par défaut)
        const num = parseInt(durationStr);
        return isNaN(num) ? 0 : num * 60000; // minutes en millisecondes
    }
    
    const [, amount, unit] = match;
    const value = parseInt(amount);
    
    switch (unit.toLowerCase()) {
        case 's': return value * 1000; // secondes
        case 'm': return value * 60000; // minutes
        case 'd': return value * 86400000; // jours (24h * 60m * 60s * 1000ms)
        default: return 0;
    }
}

module.exports = {
    name: 'poll',
    description: 'Créer un sondage',
    category: 'Information',
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: PermissionFlagsBits.SendMessages,
    default_permission: true,
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: 'yesno',
            description: 'Créer un sondage Oui/Non',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: 'question',
                    description: 'La question du sondage',
                    type: ApplicationCommandOptionType.String,
                    required: true
                },
                {
                    name: 'description',
                    description: 'Description détaillée du sondage',
                    type: ApplicationCommandOptionType.String,
                    required: false
                },
                {
                    name: 'duration',
                    description: 'Durée du sondage (ex: 30s, 5m, 1d) ou 0 pour illimité',
                    type: ApplicationCommandOptionType.String,
                    required: false
                },
                {
                    name: 'anonymous',
                    description: 'Vote anonyme (par défaut: false)',
                    type: ApplicationCommandOptionType.Boolean,
                    required: false
                }
            ]
        },
        {
            name: 'custom',
            description: 'Créer un sondage personnalisé',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: 'question',
                    description: 'La question du sondage',
                    type: ApplicationCommandOptionType.String,
                    required: true
                },
                {
                    name: 'options',
                    description: 'Options séparées par des virgules (max 5)',
                    type: ApplicationCommandOptionType.String,
                    required: true
                },
                {
                    name: 'description',
                    description: 'Description détaillée du sondage',
                    type: ApplicationCommandOptionType.String,
                    required: false
                },
                {
                    name: 'duration',
                    description: 'Durée du sondage (ex: 30s, 5m, 1d) ou 0 pour illimité',
                    type: ApplicationCommandOptionType.String,
                    required: false
                },
                {
                    name: 'multiple',
                    description: 'Autoriser plusieurs votes par personne',
                    type: ApplicationCommandOptionType.Boolean,
                    required: false
                },
                {
                    name: 'anonymous',
                    description: 'Vote anonyme (par défaut: false)',
                    type: ApplicationCommandOptionType.Boolean,
                    required: false
                }
            ]
        },
        {
            name: 'approve',
            description: 'Approuver un sondage en attente',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: 'poll_id',
                    description: 'ID du sondage à approuver',
                    type: ApplicationCommandOptionType.String,
                    required: true
                }
            ]
        },
        {
            name: 'reject',
            description: 'Rejeter un sondage en attente',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: 'poll_id',
                    description: 'ID du sondage à rejeter',
                    type: ApplicationCommandOptionType.String,
                    required: true
                },
                {
                    name: 'reason',
                    description: 'Raison du rejet',
                    type: ApplicationCommandOptionType.String,
                    required: false
                }
            ]
        },
        {
            name: 'end',
            description: 'Terminer un sondage',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: 'poll_id',
                    description: 'ID du sondage à terminer',
                    type: ApplicationCommandOptionType.String,
                    required: true
                }
            ]
        },
        {
            name: 'list',
            description: 'Lister les sondages en attente d\'approbation',
            type: ApplicationCommandOptionType.Subcommand
        }
    ],

    async run(client, interaction) {
        const subcommand = interaction.options.getSubcommand();
        const guildId = interaction.guild.id;
        const pollsDir = path.join(__dirname, '../../../db/polls');
        
        // Créer le dossier polls s'il n'existe pas
        if (!fs.existsSync(pollsDir)) {
            fs.mkdirSync(pollsDir, { recursive: true });
        }

        switch (subcommand) {
            case 'yesno':
                await handleYesNoPoll(interaction, guildId, pollsDir);
                break;
            case 'custom':
                await handleCustomPoll(interaction, guildId, pollsDir);
                break;
            case 'approve':
                await handleApprovePoll(interaction, guildId, pollsDir);
                break;
            case 'reject':
                await handleRejectPoll(interaction, guildId, pollsDir);
                break;
            case 'end':
                await handleEndPoll(interaction, guildId, pollsDir);
                break;
            case 'list':
                await handleListPolls(interaction, guildId, pollsDir);
                break;
        }
    }
};

async function handleYesNoPoll(interaction, guildId, pollsDir) {
    const question = interaction.options.getString('question');
    const description = interaction.options.getString('description') || '';
    const durationStr = interaction.options.getString('duration') || '0';
    const duration = parseDuration(durationStr);
    const anonymous = interaction.options.getBoolean('anonymous') || false;

    const pollId = Date.now().toString();
    const pollData = {
        pollId,
        guildId,
        channelId: interaction.channel.id,
        messageId: null,
        authorId: interaction.user.id,
        title: question,
        description,
        type: 'yesno',
        options: [
            {
                id: 'yes',
                label: 'Oui',
                emoji: '✅',
                votes: []
            },
            {
                id: 'no',
                label: 'Non',
                emoji: '❌',
                votes: []
            }
        ],
        customOptions: [],
        status: 'active',
        requiresApproval: false,
        approvedBy: null,
        createdAt: new Date().toISOString(),
        endsAt: duration > 0 ? new Date(Date.now() + duration).toISOString() : null,
        allowMultipleVotes: false,
        anonymousVoting: anonymous,
        totalVotes: 0,
        lastRefresh: new Date().toISOString()
    };

    const embed = createPollEmbed(pollData);
    const buttons = createPollButtons(pollData);

    const message = await interaction.reply({ embeds: [embed], components: [buttons], withResponse: true });
    
    pollData.messageId = message.id;
    savePoll(pollData);

    // Programmer la fin du sondage si une durée est définie
    if (duration > 0) {
        setTimeout(() => endPoll(pollId, pollsDir, interaction.client), duration);
    }

    // Démarrer le refresh automatique
    startAutoRefresh(pollId, pollsDir, interaction.client);
}

async function handleCustomPoll(interaction, guildId, pollsDir) {
    const question = interaction.options.getString('question');
    const optionsString = interaction.options.getString('options');
    const description = interaction.options.getString('description') || '';
    const durationStr = interaction.options.getString('duration') || '0';
    const duration = parseDuration(durationStr);
    const multiple = interaction.options.getBoolean('multiple') || false;
    const anonymous = interaction.options.getBoolean('anonymous') || false;

    const optionsArray = optionsString.split(',').map(opt => opt.trim()).filter(opt => opt.length > 0);
    
    if (optionsArray.length < 2) {
        return interaction.reply({ content: '❌ Vous devez fournir au moins 2 options.' });
    }
    
    if (optionsArray.length > 5) {
        return interaction.reply({ content: '❌ Vous ne pouvez pas avoir plus de 5 options.' });
    }

    const pollId = Date.now().toString();
    const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣'];
    
    const options = optionsArray.map((option, index) => ({
        id: `option_${index}`,
        label: option,
        emoji: emojis[index],
        votes: []
    }));

    const pollData = {
        pollId,
        guildId,
        channelId: interaction.channel.id,
        messageId: null,
        authorId: interaction.user.id,
        title: question,
        description,
        type: 'custom',
        options,
        customOptions: optionsArray,
        status: 'pending_approval',
        requiresApproval: true,
        approvedBy: null,
        createdAt: new Date().toISOString(),
        endsAt: duration > 0 ? new Date(Date.now() + duration).toISOString() : null,
        allowMultipleVotes: multiple,
        anonymousVoting: anonymous,
        totalVotes: 0,
        lastRefresh: new Date().toISOString()
    };

    savePoll(pollData);

    const embed = new EmbedBuilder()
        .setTitle('🔄 Sondage en attente d\'approbation')
        .setDescription(`Votre sondage personnalisé a été créé et est en attente d'approbation par un modérateur.\n\n**Question:** ${question}\n**Options:** ${optionsArray.join(', ')}\n\n**ID du sondage:** \`${pollId}\``)
        .setColor('#FFA500')
        .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    // Notifier les modérateurs
    await notifyModerators(interaction, pollData);
}

async function handleApprovePoll(interaction, guildId, pollsDir) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return interaction.reply({ content: '❌ Vous n\'avez pas la permission d\'approuver des sondages.' });
    }

    const pollId = interaction.options.getString('poll_id');
    const pollData = loadPoll(pollId);

    if (!pollData) {
        return interaction.reply({ content: '❌ Sondage introuvable.' });
    }

    if (pollData.status !== 'pending_approval') {
        return interaction.reply({ content: '❌ Ce sondage n\'est pas en attente d\'approbation.' });
    }

    pollData.status = 'active';
    pollData.approvedBy = interaction.user.id;

    const embed = createPollEmbed(pollData);
    const buttons = createPollButtons(pollData);

    const channel = interaction.guild.channels.cache.get(pollData.channelId);
    if (channel) {
        const message = await channel.send({ embeds: [embed], components: [buttons] });
        pollData.messageId = message.id;
        
        savePoll(pollData);

        // Programmer la fin du sondage si une durée est définie
        if (pollData.endsAt) {
            const timeLeft = new Date(pollData.endsAt).getTime() - Date.now();
            if (timeLeft > 0) {
                setTimeout(() => endPoll(pollId, pollsDir, interaction.client), timeLeft);
            }
        }

        // Démarrer le refresh automatique
        startAutoRefresh(pollId, pollsDir, interaction.client);

        await interaction.reply({ content: `✅ Sondage approuvé et publié dans ${channel}.` });
    } else {
        await interaction.reply({ content: '❌ Canal introuvable.' });
    }
}

async function handleRejectPoll(interaction, guildId, pollsDir) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return interaction.reply({ content: '❌ Vous n\'avez pas la permission de rejeter des sondages.' });
    }

    const pollId = interaction.options.getString('poll_id');
    const reason = interaction.options.getString('reason') || 'Aucune raison spécifiée';
    const pollData = loadPoll(pollId);

    if (!pollData) {
        return interaction.reply({ content: '❌ Sondage introuvable.' });
    }

    if (pollData.status !== 'pending_approval') {
        return interaction.reply({ content: '❌ Ce sondage n\'est pas en attente d\'approbation.' });
    }

    // Supprimer le sondage
    deletePoll(pollId);

    const embed = new EmbedBuilder()
        .setTitle('❌ Sondage rejeté')
        .setDescription(`Votre sondage a été rejeté par un modérateur.\n\n**Raison:** ${reason}`)
        .setColor('#FF0000')
        .setTimestamp();

    // Notifier l'auteur du sondage
    try {
        const author = await interaction.client.users.fetch(pollData.authorId);
        await author.send({ embeds: [embed] });
    } catch (error) {
        console.log('Impossible d\'envoyer un message privé à l\'auteur du sondage');
    }

    await interaction.reply({ content: `✅ Sondage rejeté. L'auteur a été notifié.` });
}

async function handleEndPoll(interaction, guildId, pollsDir) {
    const pollId = interaction.options.getString('poll_id');
    
    await endPoll(pollId, pollsDir, interaction.client);
    await interaction.reply({ content: '✅ Sondage terminé.' });
}

async function handleListPolls(interaction, guildId, pollsDir) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
        return interaction.reply({ content: '❌ Vous n\'avez pas la permission de voir les sondages en attente.' });
    }

    const allPolls = getAllPolls();
    const pendingPolls = allPolls.filter(poll => poll.status === 'pending_approval' && poll.guildId === guildId);

    if (pendingPolls.length === 0) {
        return interaction.reply({ content: '✅ Aucun sondage en attente d\'approbation.' });
    }

    const embed = new EmbedBuilder()
        .setTitle('📋 Sondages en attente d\'approbation')
        .setColor('#FFA500')
        .setTimestamp();

    pendingPolls.forEach(poll => {
        const author = `<@${poll.authorId}>`;
        const createdAt = new Date(poll.createdAt).toLocaleString('fr-FR');
        embed.addFields({
            name: `ID: ${poll.pollId}`,
            value: `**Question:** ${poll.title}\n**Auteur:** ${author}\n**Créé le:** ${createdAt}`,
            inline: false
        });
    });

    await interaction.reply({ embeds: [embed] });
}

function createPollEmbed(pollData) {
    const embed = new EmbedBuilder()
        .setTitle(`📊 ${pollData.title}`)
        .setTimestamp();

    if (pollData.description) {
        embed.setDescription(pollData.description);
    }

    // Calculer le total des votes pour le footer
    let totalVotes = 0;
    for (const option of pollData.options) {
        totalVotes += option.votes.length;
    }

    // Changer la couleur selon le statut
    if (pollData.status === 'ended') {
        embed.setColor('#FF0000'); // Rouge quand terminé
        embed.setFooter({ text: `Sondage terminé • Total: ${totalVotes} vote(s)` });
        
        // Afficher le gagnant dans l'embed
        if (totalVotes > 0) {
            const maxVotes = Math.max(...pollData.options.map(opt => opt.votes.length));
            const winners = pollData.options.filter(opt => opt.votes.length === maxVotes);
            
            if (winners.length === 1) {
                embed.addFields({ 
                    name: '🏆 Gagnant', 
                    value: `${winners[0].emoji} **${winners[0].label}** avec ${winners[0].votes.length} vote(s)` 
                });
            } else {
                const winnersList = winners.map(w => `${w.emoji} **${w.label}**`).join(', ');
                embed.addFields({ 
                    name: '🏆 Égalité', 
                    value: `${winnersList} avec ${maxVotes} vote(s) chacun` 
                });
            }
        }
    } else {
        embed.setColor('#0099FF'); // Bleu quand actif
        embed.setFooter({ text: `Total: ${totalVotes} vote(s) • Dernière mise à jour` });
    }

    if (pollData.endsAt && pollData.status !== 'ended') {
        const endTime = Math.floor(new Date(pollData.endsAt).getTime() / 1000);
        embed.addFields({ name: 'Se termine', value: `<t:${endTime}:R>` });
    }

    return embed;
}

function createPollButtons(pollData) {
    const row = new ActionRowBuilder();

    for (const option of pollData.options) {
        const voteCount = option.votes ? option.votes.length : 0;
        const label = `${option.label} (${voteCount})`;
        
        // Déterminer le style du bouton
        let buttonStyle = ButtonStyle.Primary;
        if (pollData.status === 'ended') {
            // Trouver l'option avec le plus de votes
            const maxVotes = Math.max(...pollData.options.map(opt => opt.votes ? opt.votes.length : 0));
            if (voteCount === maxVotes && maxVotes > 0) {
                buttonStyle = ButtonStyle.Danger; // Rouge pour le gagnant
            } else {
                buttonStyle = ButtonStyle.Secondary; // Gris pour les autres
            }
        }
        
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`poll_vote_${pollData.pollId}_${option.id}`)
                .setLabel(label)
                .setEmoji(option.emoji)
                .setStyle(buttonStyle)
                .setDisabled(pollData.status === 'ended')
        );
    }

    return row;
}

function createProgressBar(percentage) {
    const filledBlocks = Math.round(percentage / 10);
    const emptyBlocks = 10 - filledBlocks;
    return '█'.repeat(filledBlocks) + '░'.repeat(emptyBlocks) + ` ${percentage}%`;
}

async function endPoll(pollId, pollsDir, client) {
    const pollData = loadPoll(pollId);
    
    if (!pollData || pollData.status === 'ended') {
        return;
    }

    pollData.status = 'ended';
    savePoll(pollData);

    const embed = createPollEmbed(pollData);
    
    try {
        const channel = client.channels.cache.get(pollData.channelId);
        if (channel) {
            const message = await channel.messages.fetch(pollData.messageId).catch(() => null);
            if (message && message.edit) {
                await message.edit({ embeds: [embed], components: [] });
            } else {
                console.log('Message de sondage introuvable ou non modifiable:', pollData.messageId);
            }
        } else {
            console.log('Canal de sondage introuvable:', pollData.channelId);
        }
    } catch (error) {
        console.error('Erreur lors de la mise à jour du message de sondage:', error);
    }
}

function startAutoRefresh(pollId, pollsDir, client) {
    const refreshInterval = setInterval(async () => {
        const pollData = loadPoll(pollId);
        
        if (!pollData || pollData.status === 'ended') {
            clearInterval(refreshInterval);
            return;
        }

        // Vérifier si le sondage doit se terminer
        if (pollData.endsAt && new Date() >= new Date(pollData.endsAt)) {
            clearInterval(refreshInterval);
            await endPoll(pollId, pollsDir, client);
            return;
        }

        pollData.lastRefresh = new Date().toISOString();
        savePoll(pollData);

        const embed = createPollEmbed(pollData);
        const buttons = createPollButtons(pollData);
        
        try {
            const channel = client.channels.cache.get(pollData.channelId);
            if (channel) {
                const message = await channel.messages.fetch(pollData.messageId).catch(() => null);
                if (message && message.edit) {
                    await message.edit({ embeds: [embed], components: [buttons] });
                }
            }
        } catch (error) {
            // Erreur silencieuse pour éviter le spam dans la console
        }
    }, 30000); // Refresh toutes les 30 secondes
}

async function notifyModerators(interaction, pollData) {
    const embed = new EmbedBuilder()
        .setTitle('🔔 Nouveau sondage en attente d\'approbation')
        .setDescription(`Un nouveau sondage personnalisé nécessite votre approbation.\n\n**Auteur:** ${interaction.user}\n**Question:** ${pollData.title}\n**Options:** ${pollData.customOptions.join(', ')}\n\n**ID:** \`${pollData.pollId}\`\n\nUtilisez \`/poll approve ${pollData.pollId}\` pour approuver ou \`/poll reject ${pollData.pollId}\` pour rejeter.`)
        .setColor('#FFA500')
        .setTimestamp();

    // Envoyer dans un canal de modération (à adapter selon votre configuration)
    const modChannel = interaction.guild.channels.cache.find(ch => ch.name.includes('mod') || ch.name.includes('admin'));
    if (modChannel) {
        await modChannel.send({ embeds: [embed] });
    }
}

// Fonction pour restaurer les timers de sondages au démarrage du bot
async function restorePollTimers(client) {
    try {
        // Effectuer un nettoyage automatique au démarrage
        console.log('🧹 Nettoyage automatique des sondages...');
        const cleanedCount = await cleanupPolls(client);
        if (cleanedCount > 0) {
            console.log(`🗑️ ${cleanedCount} sondage(s) obsolète(s) supprimé(s)`);
        }

        const allPolls = getAllPolls();
        const activePolls = allPolls.filter(poll => poll.status === 'active');

        for (const pollData of activePolls) {
            if (pollData.endsAt) {
                const timeLeft = new Date(pollData.endsAt).getTime() - Date.now();
                
                if (timeLeft <= 0) {
                    // Le sondage aurait dû se terminer, le terminer maintenant
                    await endPoll(pollData.pollId, null, client);
                } else {
                    // Programmer la fin du sondage
                    setTimeout(() => endPoll(pollData.pollId, null, client), timeLeft);
                }
            }
            
            // Redémarrer le refresh automatique
            startAutoRefresh(pollData.pollId, null, client);
        }
        
        console.log(`✅ Timers restaurés pour ${activePolls.length} sondages actifs`);

        // Programmer un nettoyage automatique quotidien
        setInterval(async () => {
            console.log('🧹 Nettoyage automatique quotidien des sondages...');
            const dailyCleanedCount = await cleanupPolls(client);
            if (dailyCleanedCount > 0) {
                console.log(`🗑️ ${dailyCleanedCount} sondage(s) obsolète(s) supprimé(s)`);
            }
        }, 24 * 60 * 60 * 1000); // Toutes les 24 heures
        
    } catch (error) {
        console.error('Erreur lors de la restauration des timers de sondages:', error);
    }
}

module.exports.restorePollTimers = restorePollTimers;
module.exports.cleanupPolls = cleanupPolls;