import { it } from "vitest";
import { ujiPulau } from "./pulauBot";

it("60 balapan tingkat 0 di pulau: semua finish, adil, dan tidak ada yang tersangkut", () => ujiPulau(0), 240_000);
