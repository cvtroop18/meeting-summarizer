#!/bin/bash
cd "$(dirname "$0")" || exit 1
if ! python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1", 8000)); s.close()' 2>/dev/null; then
  echo "LocalMinutes cannot start: port 8000 is already in use. Close the other server and try again."
  read -r -p "Press Return to close... " _
  exit 1
fi
python3 -m http.server 8000 --bind 127.0.0.1 >/tmp/localminutes-http.log 2>&1 &
SERVER_PID=$!
sleep 1
if ! kill -0 "$SERVER_PID" 2>/dev/null; then
  echo "LocalMinutes server failed to start. See /tmp/localminutes-http.log."
  read -r -p "Press Return to close... " _
  exit 1
fi
open "http://127.0.0.1:8000/"
echo "LocalMinutes is running at http://127.0.0.1:8000/ (server PID $SERVER_PID). Close this window to stop it."
wait "$SERVER_PID"
