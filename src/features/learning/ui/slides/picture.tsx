"use client";

import { createContext, useContext } from "react";

import { cn } from "@/lib/utils";

import type { ButtonPart, Cell, Draw, Over, Picture, Tag } from "../../picture";
import css from "./picture.module.css";

/** The point someone is on: its number stands out on the picture. */
export const ActiveMark = createContext<number | null>(null);

/**
 * A picture on a slide: a screen, a sheet of paper, a phone or people talking,
 * drawn from its parts. Everything is sized in em, so it scales with the slide.
 */
export function PictureView({ picture, className }: { picture: Picture; className?: string }) {
  const { on, alt, path, menu, body, over } = picture;
  // What's behind an open window fades, but not the header with the button that opened it.
  const [first, ...rest] = body;
  const header = over?.length && first?.is === "head" ? first : null;
  const under = header ? rest : body;

  const content = (
    <div className={css.main}>
      {header ? <Part part={header} /> : null}
      {over?.length ? (
        <div className={css.stack}>
          <div className={css.under}>
            <Parts parts={under} />
          </div>
          <div className={css.overs}>
            {over.map((window, i) => (
              <OverView key={i} over={window} />
            ))}
          </div>
        </div>
      ) : (
        <Parts parts={under} />
      )}
    </div>
  );

  return (
    <div role="img" aria-label={alt} className={cn(css.picture, css[on], className)}>
      {on === "web" ? (
        <div className={css.bar}>
          <i />
          <i />
          <i />
          <span>app.salescenta.com{path}</span>
        </div>
      ) : null}
      {menu ? (
        <div className={css.app}>
          <div className={css.side}>
            {menu.items.map((item) => (
              <div key={item} className={cn(item === menu.on && css.sideOn)}>
                <i />
                <span>{item}</span>
                {item === menu.on ? <Mark n={menu.mark} /> : null}
              </div>
            ))}
          </div>
          {content}
        </div>
      ) : (
        content
      )}
    </div>
  );
}

function Mark({ n }: { n?: number }) {
  const active = useContext(ActiveMark);
  return n ? <b className={cn(css.mark, active === n && css.markOn)}>{n}</b> : null;
}

const ring = (mark?: number) => mark && css.ring;

function TagView({ tag }: { tag: Tag }) {
  return (
    <>
      <Mark n={tag.mark} />
      <span className={cn(css.tag, css[tag.tone], ring(tag.mark))}>{tag.text}</span>
    </>
  );
}

function ButtonView({ button }: { button: ButtonPart }) {
  return (
    <span className={cn(css.button, button.main && css.mainButton, ring(button.mark))}>
      {button.text}
      <Mark n={button.mark} />
    </span>
  );
}

function CellView({ cell }: { cell: Cell }) {
  if (typeof cell === "string") return <span>{cell}</span>;
  if (cell.tag) {
    return (
      <span>
        <TagView tag={cell.tag} />
      </span>
    );
  }
  return (
    <span className={cn(cell.red && css.redText)}>
      <Mark n={cell.mark} />
      <span className={cn(ring(cell.mark))}>{cell.text}</span>
      {cell.small ? <small>{cell.small}</small> : null}
    </span>
  );
}

function OverView({ over }: { over: Over }) {
  if (over.as === "menu") {
    return (
      <div className={css.menu}>
        {over.items.map((item) => (
          <div key={item.text} className={cn(item.on && css.menuOn, item.red && css.redText)}>
            <Mark n={item.mark} />
            {item.text}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={over.as === "panel" ? css.panel : css.dialog}>
      <strong>{over.title}</strong>
      {over.text ? <p>{over.text}</p> : null}
      <Parts parts={over.body} />
      <div className={css.actions}>
        {over.buttons.map((button) => (
          <ButtonView key={button.text} button={button} />
        ))}
      </div>
    </div>
  );
}

function Parts({ parts }: { parts: Draw[] }) {
  return parts.map((part, i) => <Part key={i} part={part} />);
}

const PRODUCT_COLOURS = ["#dbe8f3", "#e7e0f2", "#f4e5cf", "#d8ecdf", "#f5dcdc", "#e4e9d4"];

const fr = (widths: number[]) => widths.map((width) => `minmax(0, ${width}fr)`).join(" ");

function Part({ part }: { part: Draw }) {
  switch (part.is) {
    case "head":
      return (
        <div className={css.head}>
          {part.back ? <span className={css.back}>← {part.back}</span> : null}
          <strong>
            {part.title}
            {part.tag ? <TagView tag={part.tag} /> : null}
          </strong>
          {part.buttons ? (
            <span className={css.actions}>
              {part.buttons.map((button) => (
                <ButtonView key={button.text} button={button} />
              ))}
            </span>
          ) : null}
        </div>
      );
    case "tabs":
    case "chips":
      return (
        <div className={css[part.is]}>
          {part.items.map((item) => (
            <span key={item} className={cn(item === part.on && css.on)}>
              {item}
              {item === part.on ? <Mark n={part.mark} /> : null}
            </span>
          ))}
        </div>
      );
    case "search":
      return (
        <div className={cn(css.search, ring(part.mark))}>
          <Mark n={part.mark} />
          <span>{part.text}</span>
        </div>
      );
    case "table": {
      const columns = { gridTemplateColumns: fr(part.widths ?? part.cols.map(() => 1)) };
      return (
        <div className={css.table}>
          <div style={columns}>
            {part.cols.map((col, i) => (
              <span key={i}>{col}</span>
            ))}
          </div>
          {part.rows.map((row, i) => (
            <div key={i} style={columns}>
              {row.map((cell, j) => (
                <CellView key={j} cell={cell} />
              ))}
            </div>
          ))}
        </div>
      );
    }
    case "fields":
      return (
        <div className={css.fields} style={{ gridTemplateColumns: fr(Array(part.across).fill(1)) }}>
          {part.items.map((field) => (
            <div key={field.label}>
              <label>
                <Mark n={field.mark} />
                {field.label}
              </label>
              <div className={cn(css.input, ring(field.mark))}>
                <span>{field.value}</span>
                {field.hint ? <em>{field.hint}</em> : null}
              </div>
            </div>
          ))}
        </div>
      );
    case "facts":
      return (
        <div
          className={part.across ? css.factsAcross : css.facts}
          style={part.across ? { gridTemplateColumns: fr(Array(part.across).fill(1)) } : undefined}
        >
          {part.items.map((fact) => (
            <div key={fact.label}>
              <em>{fact.label}</em>
              <span>
                <Mark n={fact.mark} />
                <span className={cn(ring(fact.mark))}>
                  {fact.value}
                  {fact.edit ? <i>✎</i> : null}
                </span>
              </span>
            </div>
          ))}
        </div>
      );
    case "lines":
      return (
        <div className={css.lines}>
          {part.items.map((line, i) => (
            <div key={i} className={cn(line.strong && css.strong)}>
              <span>
                {line.text}
                {line.small ? <small>{line.small}</small> : null}
              </span>
              <span>
                <Mark n={line.mark} />
                <span className={cn(ring(line.mark))}>{line.value}</span>
              </span>
            </div>
          ))}
        </div>
      );
    case "buttons":
      return (
        <div className={css.actions}>
          {part.items.map((button) => (
            <ButtonView key={button.text} button={button} />
          ))}
        </div>
      );
    case "pick":
      return (
        <div className={css.pick}>
          {part.label || part.mark ? (
            <label>
              <Mark n={part.mark} />
              {part.label}
            </label>
          ) : null}
          <div className={cn(ring(part.mark))}>
            {part.items.map((item) => (
              <span key={item} className={cn(item === part.on && css.on)}>
                {item}
              </span>
            ))}
          </div>
        </div>
      );
    case "choices":
      return (
        <div className={css.choices}>
          {part.items.map((choice) => (
            <div key={choice.title} className={cn(choice.on && css.on, ring(choice.mark))}>
              <strong>
                <Mark n={choice.mark} />
                {choice.title}
              </strong>
              <span>{choice.text}</span>
            </div>
          ))}
        </div>
      );
    case "checks":
      return (
        <div className={css.checks}>
          {part.items.map((check) => (
            <div key={check.text}>
              <i className={cn(check.on && css.ticked)}>{check.on ? "✓" : null}</i>
              <span>{check.text}</span>
              <Mark n={check.mark} />
            </div>
          ))}
        </div>
      );
    case "file":
      return (
        <div className={cn(css.file, ring(part.mark))}>
          <Mark n={part.mark} />
          <strong>{part.name}</strong>
          <span>{part.text}</span>
        </div>
      );
    case "stats":
      return (
        <div className={css.stats} style={{ gridTemplateColumns: fr(part.items.map(() => 1)) }}>
          {part.items.map((stat) => (
            <div key={stat.label}>
              <em>
                <Mark n={stat.mark} />
                {stat.label}
              </em>
              <strong>{stat.value}</strong>
              {stat.small ? <small>{stat.small}</small> : null}
            </div>
          ))}
        </div>
      );
    case "bars":
      return (
        <div className={css.card}>
          <strong>
            {part.title}
            <Mark n={part.mark} />
          </strong>
          <div className={css.bars}>
            {part.items.map((bar) => (
              <div key={bar.label}>
                <span>{bar.label}</span>
                <span>
                  <i style={{ width: `${bar.share}%` }} />
                </span>
                <span>{bar.value}</span>
              </div>
            ))}
          </div>
        </div>
      );
    case "chat":
      return (
        <div className={css.chat}>
          {part.items.map((message, i) => {
            const words = (
              <p key={i} className={cn(css[message.from], ring(message.mark))}>
                <Mark n={message.mark} />
                {message.text}
              </p>
            );
            if (!message.who) return words;
            return (
              <div key={i} className={cn(css.said, message.from === "us" && css.saidByUs)}>
                <small>{message.who}</small>
                {words}
              </div>
            );
          })}
        </div>
      );
    case "note":
      return (
        <p className={cn(css.note, css[part.tone ?? "grey"], ring(part.mark))}>
          <Mark n={part.mark} />
          {part.text}
        </p>
      );
    case "tiles":
      return (
        <div className={css.tiles}>
          {part.items.map((tile, i) => (
            <div key={tile.name} className={cn(!tile.stock && css.soldOut)}>
              <i style={{ background: PRODUCT_COLOURS[i % PRODUCT_COLOURS.length] }} />
              <span>
                {tile.name}
                {i === 0 ? <Mark n={part.mark} /> : null}
              </span>
              <strong>{tile.price}</strong>
              <small>{tile.stock ? `${tile.stock} in stock` : "Out of stock"}</small>
            </div>
          ))}
        </div>
      );
    case "card":
      return (
        <div className={cn(css.card, part.way && css[part.way], ring(part.mark))}>
          {part.title ? (
            <strong>
              {part.way ? <i>{part.way === "right" ? "✓" : "✕"}</i> : null}
              {part.title}
              <Mark n={part.mark} />
            </strong>
          ) : null}
          <Parts parts={part.body} />
        </div>
      );
    case "split":
      return (
        <div className={css.split}>
          <div>
            <Parts parts={part.left} />
          </div>
          <div>
            <Parts parts={part.right} />
          </div>
        </div>
      );
  }
}
