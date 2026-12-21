"use client";

import { useState } from "react";

import BackButton from "@/shared/ui/back-button";
import PageHeader from "@/shared/ui/page-header";
import { Stepper } from "@/shared/ui/stepper";

import type { UploadResult } from "../api";
import { guessMatches, toUploadRows, type FileRow, type Matches, type UploadRow } from "../fields";
import { FileStep } from "./file-step";
import { MatchStep } from "./match-step";
import { ResultStep } from "./result-step";
import { ReviewStep } from "./review-step";

const STEPS = ["Choose a file", "Match columns", "Check and add"];

type SheetFile = { name: string; headers: string[]; rows: FileRow[] };

type Stage =
  | { step: "file" }
  | { step: "match"; file: SheetFile; matches: Matches }
  /** `file` is missing once some have been added: there's no going back to the columns. */
  | { step: "review"; id: string; rows: UploadRow[]; from?: { file: SheetFile; matches: Matches } }
  | { step: "done"; result: UploadResult; rows: UploadRow[] };

const NUMBER = { file: 0, match: 1, review: 2, done: 3 } as const;

/**
 * Adds people from the company's own spreadsheet: choose it, say what each
 * column is, then check every row before anything is saved.
 */
export function UploadPage() {
  const [stage, setStage] = useState<Stage>({ step: "file" });
  const review = (rows: UploadRow[], from?: { file: SheetFile; matches: Matches }) =>
    setStage({ step: "review", id: crypto.randomUUID(), rows, from });

  return (
    <>
      <BackButton href="/dashboard/employees" label="Back to employees" className="mb-0" />
      <PageHeader
        title="Upload employees"
        description="Use your own spreadsheet. Nothing is saved until you’ve checked it."
      />
      <Stepper steps={STEPS} current={NUMBER[stage.step]} label="Upload steps" />

      {stage.step === "file" ? (
        <FileStep
          onRead={(file) => setStage({ step: "match", file, matches: guessMatches(file.headers) })}
        />
      ) : stage.step === "match" ? (
        <MatchStep
          file={stage.file}
          matches={stage.matches}
          onChange={(matches) => setStage({ ...stage, matches })}
          onBack={() => setStage({ step: "file" })}
          onNext={() =>
            review(toUploadRows(stage.file.rows, stage.matches), { file: stage.file, matches: stage.matches })
          }
        />
      ) : stage.step === "review" ? (
        <ReviewStep
          key={stage.id}
          id={stage.id}
          startingRows={stage.rows}
          onBack={stage.from ? () => setStage({ step: "match", ...stage.from! }) : undefined}
          onAdded={(result, rows) => setStage({ step: "done", result, rows })}
        />
      ) : (
        <ResultStep
          result={stage.result}
          // Only the rows that were left out: the others are in.
          onFix={() => review(stage.result.failedRows.map((row) => stage.rows[row.rowIndex - 1]).filter(Boolean))}
          onAnother={() => setStage({ step: "file" })}
        />
      )}
    </>
  );
}
