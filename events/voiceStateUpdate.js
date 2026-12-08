import { Events } from "discord.js";

export const name = Events.VoiceStateUpdate;

export function findTrackedSession(client, channelId) {
    if (!channelId) return null;

    if (client.focusSessions?.has(channelId)) {
        return {
            map: client.focusSessions,
            session: client.focusSessions.get(channelId),
        };
    }

    if (client.pomoSessions?.has(channelId)) {
        return {
            map: client.pomoSessions,
            session: client.pomoSessions.get(channelId),
        };
    }

    return null;
}

/**
 * @param {import('discord.js').VoiceState} oldState
 * @param {import('discord.js').VoiceState} newState
 */
export async function execute(oldState, newState) {
    if (oldState.channelId === newState.channelId) return;

    const joined = findTrackedSession(newState.client, newState.channelId);
    const joinedHumanCount =
        newState.channel?.members.filter((member) => !member.user.bot).size ?? 0;
    if (joined?.session.cleanupTimer && joinedHumanCount > 0) {
        clearTimeout(joined.session.cleanupTimer);
        joined.session.cleanupTimer = null;
    }

    const left = findTrackedSession(oldState.client, oldState.channelId);
    const humanCount =
        oldState.channel?.members.filter((member) => !member.user.bot).size ?? 0;

    if (left && humanCount === 0 && !left.session.cleanupTimer) {
        left.session.cleanupTimer = setTimeout(async () => {
            if (!left.map.has(oldState.channelId)) return;

            if (left.session.phaseTimer) {
                clearTimeout(left.session.phaseTimer);
                left.session.phaseTimer = null;
            }

            left.session.cleanupTimer = null;
            left.map.delete(oldState.channelId);
            await oldState.channel?.delete("Auto-cleanup: room empty.").catch(() => {});
        }, 30_000);
    }
}
