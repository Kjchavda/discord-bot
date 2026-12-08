import { Events } from "discord.js";

import { findTrackedSession } from "./voiceStateUpdate.js";

export const name = Events.ChannelDelete;

export function execute(channel) {
    const tracked = findTrackedSession(channel.client, channel.id);
    if (!tracked) return;

    if (tracked.session.cleanupTimer) {
        clearTimeout(tracked.session.cleanupTimer);
        tracked.session.cleanupTimer = null;
    }

    if (tracked.session.phaseTimer) {
        clearTimeout(tracked.session.phaseTimer);
        tracked.session.phaseTimer = null;
    }

    tracked.map.delete(channel.id);
}
