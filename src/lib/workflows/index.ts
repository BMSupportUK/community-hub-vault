import { registerWorkflows } from "@lovable.dev/workflows-sdk";
import { premierLeagueCards } from "./premier-league-cards";
import { footballFixtureCards } from "./football-fixture-cards";
import { rugbyPassImport } from "./rugby-pass-import";
import { sportsChannelFinder, sportsChannelFinderSchedule } from "./sports-channel-finder";
import { talkNewContent, talkNewContentSchedule } from "./talk-new-content";
export default registerWorkflows({ workflows: [premierLeagueCards, footballFixtureCards, rugbyPassImport, sportsChannelFinder, talkNewContent], triggers: [sportsChannelFinderSchedule, talkNewContentSchedule] });