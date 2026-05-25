const { EmbedBuilder } = require('discord.js');
const { GUILD_ID } = require('../config.json');  // L'ID de votre serveur spécifique
const logger = require('../utils/logger');
const moment = require('moment');
moment.locale('fr');

module.exports = {
    name: 'guildMemberUpdate',
    once: false,
    start: true,
    async execute(client, oldMember, newMember) {
        try {

            if (oldMember.guild.id !== GUILD_ID) return;

            // Vérifier si le membre a obtenu le rôle "Membres"
            const membersRoleId = client.config.config.RoleMember;
            const hadMembersRole = oldMember.roles.cache.has(membersRoleId);
            const hasMembersRole = newMember.roles.cache.has(membersRoleId);
            
            // Si le membre vient d'obtenir le rôle "Membres", envoyer le message de bienvenue
            if (!hadMembersRole && hasMembersRole) {
                // Membre a obtenu le rôle Membres, envoi du message de bienvenue
                await sendWelcomeMessage(client, newMember);
            }
            if (oldMember.roles.cache.has(client.config.config.RoleVIP) !== newMember.roles.cache.has(client.config.config.RoleVIP)) {
                const guild = oldMember.guild;
                const RoleVIP = guild.roles.cache.get(client.config.config.RoleVIP);
                const channelVIP = guild.channels.cache.get(client.config.config.ChannelVIP);

                if (RoleVIP && channelVIP) {
                    if (channelVIP.permissionsFor(client.user).has('ManageChannels')) {
                        setTimeout(async () => {
                            try {
                                const currentRole = guild.roles.cache.get(client.config.config.RoleVIP);
                                if (currentRole) {
                                    const newName = `⭐・proof-vip-${currentRole.members.size}`;

                                    if (channelVIP.name !== newName) {
                                        await channelVIP.setName(newName);
                                    }
                                }
                            } catch (err) {
                            }
                        }, 5000);
                    }
                }
            }
        } catch (error) {
            // Erreur lors de la mise à jour du salon
        }
    }
};