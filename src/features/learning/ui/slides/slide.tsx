"use client";

import { type CSSProperties, type Ref, useState } from "react";

import { cn } from "@/lib/utils";
import { AlertCircleIcon, BanIcon, CheckIcon, CloseIcon, ShieldCheckIcon } from "@/shared/ui/icons";

import type { CourseColour, Slide } from "../../api";
import type { Picture } from "../../picture";
import { Bold, RuleLine } from "../lesson-slides";
import { Fit } from "./fit";
import { ActiveMark, PictureView } from "./picture";
import css from "./slide.module.css";

/** The ground a course's first slides sit on. */
export const COURSE_COLOURS: Record<CourseColour, string> = {
  teal: "#0d3b41",
  blue: "#14315c",
  plum: "#432350",
  green: "#1b4632",
  clay: "#642a17",
  indigo: "#2b2a63",
};

/** Sets a slide's ground, and the em everything on it is sized in. */
export function SlideFrame({
  colour,
  className,
  children,
}: {
  colour: CourseColour;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(css.frame, className)} style={{ "--ground": COURSE_COLOURS[colour] } as CSSProperties}>
      {children}
    </div>
  );
}

export function slideTitle(slide: Slide) {
  switch (slide.kind) {
    case "intro":
    case "step":
      return slide.title;
    case "before":
      return "Before you start";
    case "never":
      return "Never";
    case "trouble":
      return "If something goes wrong";
    case "remember":
      return "Remember";
    case "rules":
      return "Our company’s rules";
  }
}

type HeadingRef = Ref<HTMLHeadingElement>;

/** One slide of a lesson, as wide as it's given. */
export function SlideView({ slide, code, heading }: { slide: Slide; code: string; heading?: HeadingRef }) {
  switch (slide.kind) {
    case "intro":
      return <IntroSlide slide={slide} code={code} heading={heading} />;
    case "step":
      return <StepSlide slide={slide} heading={heading} />;
    case "before":
      return (
        <PanelSlide
          tone="ground"
          title={slideTitle(slide)}
          line={slide.items.length > 1 ? "All of these must be true." : "This must be true."}
          mark={<CheckIcon strokeWidth={2} />}
          heading={heading}
        >
          <ul className={css.items}>
            {slide.items.map((item) => (
              <li key={item}>
                <CheckIcon strokeWidth={2.6} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {slide.note ? (
            <div className={css.callout}>
              <strong>{slide.note.title}</strong>
              <p>{slide.note.text}</p>
            </div>
          ) : null}
        </PanelSlide>
      );
    case "never":
      return (
        <PanelSlide
          tone="never"
          title={slideTitle(slide)}
          line="Whatever the reason, and whoever asks."
          mark={<BanIcon strokeWidth={2} />}
          heading={heading}
        >
          <ul className={css.items}>
            {slide.items.map((item) => (
              <li key={item}>
                <CloseIcon strokeWidth={2.6} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </PanelSlide>
      );
    case "trouble":
      return (
        <PanelSlide
          tone="trouble"
          title={slideTitle(slide)}
          line="What to do about it."
          mark={<AlertCircleIcon strokeWidth={2} />}
          heading={heading}
        >
          <dl className={css.fixes}>
            {slide.items.map(({ problem, fix }) => (
              <div key={problem}>
                <dt>{problem}</dt>
                <dd>{fix}</dd>
              </div>
            ))}
          </dl>
        </PanelSlide>
      );
    case "remember":
      return (
        <article className={cn(css.slide, css.remember)}>
          <Fit className={css.rememberWords}>
            <p>{slideTitle(slide)}</p>
            <h1 ref={heading} tabIndex={-1}>
              {slide.rule}
            </h1>
          </Fit>
          <div className={css.turn}>
            <strong>Your turn</strong>
            <p>{slide.turn}</p>
          </div>
        </article>
      );
    case "rules":
      return (
        <PanelSlide
          tone="rules"
          title={slideTitle(slide)}
          line="These are set by your company, not by Centa."
          mark={<ShieldCheckIcon strokeWidth={2} />}
          heading={heading}
        >
          <div className={css.ruleList}>
            {slide.lines.map((parts, i) => (
              <RuleLine key={i} parts={parts} className={css.rule} />
            ))}
          </div>
          {slide.missing ? (
            <div className={css.callout}>
              <p>Your company hasn’t filled in all of this yet. Ask your manager.</p>
            </div>
          ) : null}
        </PanelSlide>
      );
  }
}

function IntroSlide({
  slide,
  code,
  heading,
}: {
  slide: Extract<Slide, { kind: "intro" }>;
  code: string;
  heading?: HeadingRef;
}) {
  return (
    <article className={cn(css.slide, css.intro)}>
      <div className={css.peek} aria-hidden="true">
        <PictureView picture={slide.picture} />
      </div>
      <Fit className={css.introWords}>
        <p className={css.code}>
          <b>{code}</b>
          {slide.when}
        </p>
        <h1 ref={heading} tabIndex={-1} className={css.introTitle}>
          {slide.title}
        </h1>
        <p className={css.aim}>{slide.text}</p>
        {slide.flow ? (
          <ol className={css.flow} aria-label="Stages">
            {slide.flow.stages.map((stage) => (
              <li key={stage} aria-current={stage === slide.flow?.to ? "step" : undefined}>
                {stage}
              </li>
            ))}
          </ol>
        ) : null}
      </Fit>
      <dl className={css.band}>
        {slide.facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>{fact.value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

function StepSlide({ slide, heading }: { slide: Extract<Slide, { kind: "step" }>; heading?: HeadingRef }) {
  // Pointing at a step picks out its number on the picture.
  const [active, setActive] = useState<number | null>(null);
  return (
    <article className={cn(css.slide, css.step)}>
      <Fit className={css.stepWords}>
        <p className={css.kicker}>
          Part {slide.step} of {slide.steps}
        </p>
        <h1 ref={heading} tabIndex={-1} className={css.title}>
          {slide.title}
        </h1>
        <ol className={css.points}>
          {slide.points.map((point, i) => (
            <li
              key={point}
              className={cn(active === i + 1 && css.pointOn)}
              onPointerEnter={() => setActive(i + 1)}
              onPointerLeave={() => setActive(null)}
            >
              <b aria-hidden="true">{i + 1}</b>
              <span>
                <Bold>{point}</Bold>
              </span>
            </li>
          ))}
        </ol>
        {slide.careful ? (
          <p className={css.careful}>
            <AlertCircleIcon strokeWidth={2} />
            <span>
              <Bold>{slide.careful}</Bold>
            </span>
          </p>
        ) : null}
        {slide.tip ? (
          <p className={css.tip}>
            <strong>Good to know. </strong>
            <Bold>{slide.tip}</Bold>
          </p>
        ) : null}
      </Fit>
      <Fit className={css.art}>
        <ActiveMark value={active}>
          <PictureView picture={slide.picture} />
        </ActiveMark>
      </Fit>
    </article>
  );
}

/** A slide with a bold side panel, and what matters large beside it. */
export function PanelSlide({
  tone,
  title,
  line,
  mark,
  heading,
  long,
  children,
}: {
  tone: "ground" | "never" | "trouble" | "rules";
  title: string;
  /** Under the title, or over it when the title is a question. */
  line: string;
  mark?: React.ReactNode;
  heading?: HeadingRef;
  /** The title is a sentence: smaller, with its line above it. */
  long?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article className={cn(css.slide, css.panel, css[tone], long && css.long)}>
      <Fit className={css.panelSide}>
        {long ? <p>{line}</p> : null}
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        {long ? null : <p>{line}</p>}
      </Fit>
      {mark ? (
        <div className={css.watermark} aria-hidden="true">
          {mark}
        </div>
      ) : null}
      <Fit className={css.panelBody}>{children}</Fit>
    </article>
  );
}

/** A course or a lesson as a cover: big enough to read as a thumbnail. Its title is beside it, so it's a picture. */
export function Cover({
  colour,
  label,
  title,
  picture,
  className,
}: {
  colour: CourseColour;
  label: string;
  title: string;
  picture: Picture;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={className}>
      <SlideFrame colour={colour}>
        <div className={cn(css.slide, css.cover)}>
          <div className={css.coverPeek}>
            <PictureView picture={picture} />
          </div>
          <div className={css.coverWords}>
            <b>{label}</b>
            <p>{title}</p>
          </div>
        </div>
      </SlideFrame>
    </div>
  );
}

/** The corner of a lesson's screen, on its course's colour: for a list, where its title is beside it. */
export function PictureThumbnail({ colour, picture, className }: { colour: CourseColour; picture: Picture; className?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <SlideFrame colour={colour}>
        <div className={cn(css.slide, css.corner)}>
          <PictureView picture={picture} />
        </div>
      </SlideFrame>
    </div>
  );
}

/** A slide as a small picture of itself. */
export function Thumbnail({ slide, code, colour, className }: { slide: Slide; code: string; colour: CourseColour; className?: string }) {
  return (
    <div aria-hidden="true" inert className={className}>
      <SlideFrame colour={colour}>
        <SlideView slide={slide} code={code} />
      </SlideFrame>
    </div>
  );
}
