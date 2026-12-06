import { Events } from "discord.js";

export const name = Events.VoiceStateUpdate;

/**
 * @param {import('discord.js').VoiceState} oldState
 * @param {import('discord.js').VoiceState} newState
 */
export async function execute(oldState, newState){
    if( oldState.channelId === newState.channelId ) return;

    const oldId = oldState.channelId;
    const newId = newState.channelId;

    const sessions = oldState.client.focusSessions;

    if(sessions.get(newId)){
        const session = sessions.get(newId);

        if(session.cleanupTimer){
            clearTimeout(session.cleanupTimer);
            session.cleanupTimer = null;
        }
    }

    if(sessions.get(oldId)){
        const session = sessions.get(oldId);
        if(oldState.channel?.members.size === 0){
            if(!session.cleanupTimer){
                session.cleanupTimer = setTimeout(async () => {
                    sessions.delete(oldId);
                    await oldState.channel?.delete().catch(() => {})
                }, 30000)
            }
        }
    }

}