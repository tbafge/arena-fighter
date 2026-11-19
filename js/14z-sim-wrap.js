    // ============================================================================
    // 14Z. Deterministic math around the simulation (loaded last, after every other wrapper)
    //   Every sim step and everything that sets up a match runs with the bit-exact Math functions (00m).
    // ============================================================================
    updateGamePhysics = withDetMath(updateGamePhysics);
    startMatch = withDetMath(startMatch);
    resetRoundState = withDetMath(resetRoundState);
    startPveStage = withDetMath(startPveStage);
