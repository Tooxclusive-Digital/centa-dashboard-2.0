import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { CourseColour } from "../../api";
import type { Picture } from "../../picture";
import css from "./done-slide.module.css";
import { Fit } from "./fit";
import { Cover } from "./slide";
import slide from "./slide.module.css";

/** The last slide: how far they've come, and what's next. */
export function DoneSlide({
  mark,
  title,
  line,
  done,
  total,
  next,
}: {
  mark: ReactNode;
  title: string;
  line: string;
  done: number;
  total: number;
  next: { code: string; title: string; colour: CourseColour; picture: Picture } | null;
}) {
  return (
    <article className={cn(slide.slide, css.done, next && css.withNext)}>
      <Fit className={css.words}>
        <span className={css.mark} aria-hidden="true">
          {mark}
        </span>
        <h1 data-autofocus="" tabIndex={-1}>
          {title}
        </h1>
        <p className={css.line}>{line}</p>
        <div aria-hidden="true" className={css.progress}>
          <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </div>
        <p className={css.count}>
          {done} of {total} lessons done
        </p>
      </Fit>
      {next ? (
        <div className={css.next}>
          <p>
            Up next: {next.code} {next.title}
          </p>
          <Cover colour={next.colour} label={next.code} title={next.title} picture={next.picture} className={css.cover} />
        </div>
      ) : null}
    </article>
  );
}
