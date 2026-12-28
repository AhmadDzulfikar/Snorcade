import { it } from "vitest";
import { ujiPulau } from "./pulauBot";

it("60 balapan tingkat 2 di pulau: semua finish, adil, dan tidak ada yang tersangkut", () => ujiPulau(2), 240_000);
