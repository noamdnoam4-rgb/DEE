const { Events } = require('discord.js');

module.exports = {
    name: Events.GuildMemberRemove,
    once: false,
    start: true,
    async execute(client, member) {

        try {
            const dataGuild = client.db('guild', member.guild.id);
            const channel = member.guild.channels.cache.get(client.config.config.ChannelTotalMember);
            
            if (!channel) {
                return;
            }

            setTimeout(async () => {
                try {
                    const newName = `⚡ Membres : ${member.guild.memberCount}`;

                    if (channel.name !== newName) {
                        await channel.setName(newName);
                    }
                } catch (err) {
                    // Erreur lors de la mise à jour du salon
                }
            }, 5000); // 5 secondes de délai pour éviter les rate limits

        } catch (error) {
            // Erreur lors de la mise à jour du salon
        }

    }
}