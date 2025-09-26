#!/bin/bash

# Pump.Fun Chat Client Launcher
# Usage: ./chat.sh <roomId> [username]

if [ $# -eq 0 ]; then
    echo "Usage: ./chat.sh <roomId> [username]"
    echo "Example: ./chat.sh 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump"
    echo "Example: ./chat.sh 5wVtfsFhLjxm27K9mN3ziYWCCpQwXXq7HWUiRMW7pump myusername"
    exit 1
fi

ROOM_ID=$1
USERNAME=${2:-""}

if [ -n "$USERNAME" ]; then
    bun run src/index.ts connect "$ROOM_ID" --username "$USERNAME"
else
    bun run src/index.ts connect "$ROOM_ID"
fi
