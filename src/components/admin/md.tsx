"use client";
import { Markdown, parseBlocks } from "@/lib/markdown";

/** Aperçu markdown avec le même rendu que le site. */
export const blocksOf = (md: string) => <Markdown blocks={parseBlocks(md)} />;
