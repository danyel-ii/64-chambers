import React, { useState } from "react";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import { IconButton } from "./icon-button";
import {
  Atlas,
  Copy,
  Day,
  Practice,
  Pos,
  localDay,
  due,
  newDay,
  diary,
  plan,
  modes,
  shift,
  P,
} from "./model";
export type Change = (fn: (a: Atlas) => void) => void;
export function Field({
  label,
  value,
  set,
  date = false,
}: {
  label: string;
  value: string;
  set: (v: string) => void;
  date?: boolean;
}) {
  return (
    <label>
      {label}
      {date ? (
        <input
          type="date"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      ) : (
        <textarea
          rows={Math.min(12, Math.max(2, Math.ceil(value.length / 30)))}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      )}
    </label>
  );
}
export function ScheduleEdit({
  pr,
  k,
  t,
  update,
}: {
  pr: Practice;
  k: string;
  t: Copy;
  update: Change;
}) {
  const s = pr.schedule[k];
  return (
    <div>
      <label>
        {t.schedule}
        <select
          value={s?.mode || "off"}
          onChange={(e) => {
            const mode = e.target.value as "off" | (typeof modes)[number];
            if (mode === "off" && !confirm(t.sure)) return;
            update((b) => {
              if (mode === "off") delete b.practice!.schedule[k];
              else
                b.practice!.schedule[k] = {
                  start: s?.start || localDay(),
                  mode,
                };
            });
          }}
        >
          <option value="off">{t.off}</option>
          {modes.map((m) => (
            <option key={m} value={m}>
              {t[m]}
            </option>
          ))}
        </select>
      </label>
      {s && (
        <Field
          date
          label={t.start}
          value={s.start}
          set={(v) => {
            if (v) update((b) => (b.practice!.schedule[k].start = v));
          }}
        />
      )}
      {s && s.mode !== "once" && (
        <Field
          date
          label={t.until}
          value={s.until || ""}
          set={(v) =>
            update((b) => {
              if (v) b.practice!.schedule[k].until = v;
              else delete b.practice!.schedule[k].until;
            })
          }
        />
      )}
    </div>
  );
}
export function PracticePage({
  a,
  t,
  update,
  view,
  go,
  day,
  setDay,
  open,
}: {
  a: Atlas;
  t: Copy;
  update: Change;
  view: "plan" | "self" | "diary" | "routines";
  go: (v: "self" | "routines" | "diary") => void;
  day: string;
  setDay: (v: string) => void;
  open: (p: Pos, q: Pos) => void;
}) {
  const pr = a.practice!;
  const [week, setWeek] = useState(false);
  const change = (fn: (p: Practice) => void) => update((b) => fn(b.practice!));
  const d = pr.days[day] || newDay();
  const journal = (fn: (d: Day) => void) =>
    change((p) => fn((p.days[day] ??= newDay())));
  const task = (k: string) => {
    const [p, q] = k.split("/") as Pos[];
    return a.domains[p].actions[q].statement;
  };
  const scheduled = Object.keys(pr.schedule);
  const keys = [
    ...new Set([
      ...scheduled.filter((k) => due(pr.schedule[k], day)),
      ...Object.keys(d.marks),
    ]),
  ];
  function mark(k: string, result: "done" | "missed" | "unset") {
    const old = d.marks[k];
    if (old && old.result !== result && !confirm(t.sure)) return;
    journal((x) => {
      if (result === "unset") delete x.marks[k];
      else x.marks[k] = { result, statement: old?.statement ?? task(k) };
    });
  }
  if (view === "plan")
    return (
      <>
        <p className="quote">{a.focalAspiration || t.goal}</p>
        <button className="line" onClick={() => go("self")}>
          {t.self} · 33
          <ArrowUpRight />
        </button>
        {plan.map((k) => (
          <React.Fragment key={k}>
            {k === "mind" && <p className="example">{t.analysis}</p>}
            <Field
              date={k === "target"}
              label={t[k]}
              value={pr.plan[k]}
              set={(v) => change((p) => (p.plan[k] = v))}
            />
          </React.Fragment>
        ))}
      </>
    );
  if (view === "self")
    return (
      <>
        <p>{t.selfHelp}</p>
        <p>{t.ratings}</p>
        {t.traits.split(";").map((label, i) => (
          <label className="rate" key={i}>
            {label}
            <select
              value={pr.ratings[i]}
              onChange={(e) => change((p) => (p.ratings[i] = +e.target.value))}
            >
              {Array.from({ length: 11 }, (_, n) => (
                <option key={n} value={n}>
                  {n || "—"}
                </option>
              ))}
            </select>
          </label>
        ))}
      </>
    );
  const dateBar = (
    <div className="row diaryDateBar">
      <IconButton label={t.previousDay} onClick={() => setDay(shift(day, -1))}>
        <ChevronLeft aria-hidden />
      </IconButton>
      <input
        style={{ flex: 4 }}
        type="date"
        aria-label={t.date}
        value={day}
        onChange={(e) => {
          if (e.target.value) setDay(e.target.value);
        }}
      />
      <IconButton label={t.nextDay} onClick={() => setDay(shift(day, 1))}>
        <ChevronRight aria-hidden />
      </IconButton>
      <button className="link" onClick={() => setDay(localDay())}>
        {t.today}
      </button>
    </div>
  );
  if (view === "routines")
    return (
      <>
        {dateBar}
        <p>{t.hint}</p>
        <button className="line" onClick={() => setWeek(!week)}>
          {t.weekly}
          <span />
          {week ? "−" : "+"}
        </button>
        {week && (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th />
                  {Array.from({ length: 7 }, (_, i) => (
                    <th key={i}>
                      <button
                        onClick={() => {
                          setDay(shift(day, i));
                          go("diary");
                        }}
                      >
                        {shift(day, i).slice(5)}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ...new Set([
                    ...scheduled,
                    ...Array.from({ length: 7 }, (_, i) =>
                      Object.keys(pr.days[shift(day, i)]?.marks || {}),
                    ).flat(),
                  ]),
                ].map((k) => (
                  <tr key={k}>
                    <td style={{ minWidth: 140 }}>{task(k) || k}</td>
                    {Array.from({ length: 7 }, (_, i) => {
                      const date = shift(day, i),
                        m = pr.days[date]?.marks[k];
                      return (
                        <td key={date}>
                          <button
                            title={m?.statement}
                            aria-label={date + " " + t[m?.result || "unset"]}
                            onClick={() => {
                              setDay(date);
                              go("diary");
                            }}
                          >
                            {m
                              ? m.result === "done"
                                ? "✓"
                                : "×"
                              : pr.schedule[k] && due(pr.schedule[k], date)
                                ? "○"
                                : "–"}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {P.map((p) => (
          <details key={p} open={scheduled.some((k) => k.startsWith(p + "/"))}>
            <summary>{a.domains[p].label || p}</summary>
            {P.map((q) => {
              const k = p + "/" + q;
              return task(k).trim() || pr.schedule[k] ? (
                <div key={q} className="book">
                  <button className="line" onClick={() => open(p, q)}>
                    {task(k) || t.addAction}
                    <ArrowUpRight />
                  </button>
                  <ScheduleEdit pr={pr} k={k} t={t} update={update} />
                </div>
              ) : null;
            })}
            <button
              className="link"
              onClick={() => open(p, P.find((q) => !task(p + "/" + q)) || "NW")}
            >
              {t.addAction}
            </button>
          </details>
        ))}
      </>
    );
  return (
    <>
      {dateBar}
      <button className="line" onClick={() => go("routines")}>
        {t.routines} · {scheduled.length}
        <ArrowUpRight />
      </button>
      {diary.map((k) => (
        <React.Fragment key={k}>
          {k === "actual" && (
            <>
              <h2>{t.practice}</h2>
              {!keys.length && <p className="muted">{t.hint}</p>}
              {keys.map((key) => (
                <div key={key} className="line">
                  <p>{d.marks[key]?.statement ?? task(key)}</p>
                  <div className="row">
                    {(["done", "missed", "unset"] as const).map((v) => (
                      <button
                        key={v}
                        className={
                          (d.marks[key]?.result ?? "unset") === v
                            ? "primary"
                            : "secondary"
                        }
                        aria-pressed={(d.marks[key]?.result ?? "unset") === v}
                        onClick={() => mark(key, v)}
                      >
                        {t[v]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}
          <div className="diaryWriting">
            <Field
              label={t[k]}
              value={d[k]}
              set={(v) => journal((x) => (x[k] = v))}
            />
          </div>
        </React.Fragment>
      ))}
      <details className="diaryHistory">
        <summary>{t.pastDiary}</summary>
        {Object.keys(pr.days)
          .sort()
          .reverse()
          .map((v) => {
            const entry = pr.days[v];
            const excerpt =
              entry.good.trim() ||
              entry.actual.trim() ||
              entry.again.trim() ||
              entry.morning.trim();
            return (
              <button
                className="line diaryEntry"
                key={v}
                onClick={() => {
                  setDay(v);
                  scrollTo(0, 0);
                }}
              >
                <span>
                  <time dateTime={v}>
                    {new Date(v + "T12:00:00").toLocaleDateString(
                      document.documentElement.lang,
                      { dateStyle: "long" },
                    )}
                  </time>
                  {excerpt && <small>{excerpt}</small>}
                </span>
                <ChevronRight aria-hidden />
              </button>
            );
          })}
      </details>
    </>
  );
}
