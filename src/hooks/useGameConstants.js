export const NEXT_STAGE = {
    lobby: "countdown",
    countdown: "game",
    game: "winner",
    winner: "lobby",
};

export const TIMER_STAGE = {
    lobby: -1,
    countdown: 3,
    game: 0,
    winner: 10, // Slightly longer winner screen
};
