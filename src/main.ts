import "./style.css";
import { RemoteBench } from "./bench/remote-bench.ts";
import { startGame } from "./game.ts";

startGame(new RemoteBench());
