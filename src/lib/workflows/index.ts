import { registerWorkflows } from "@lovable.dev/workflows-sdk";
import { premierLeagueCards } from "./premier-league-cards";
import { footballFixtureCards } from "./football-fixture-cards";
export default registerWorkflows({ workflows: [premierLeagueCards, footballFixtureCards] });