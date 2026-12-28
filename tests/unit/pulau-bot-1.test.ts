import { it } from "vitest";
import { ujiPulau } from "./pulauBot";

it("60 balapan tingkat 1 di pulau: semua finish, adil, dan tidak ada yang tersangkut", () => ujiPulau(1), 240_000);
