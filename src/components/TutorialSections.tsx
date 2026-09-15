"use client";

import Link from "next/link";
import { Trans } from "@/i18n/Trans";
import type { Block, TutorialSection } from "@/content/tutorial/types";

function Paragraph({ block }: { block: Extract<Block, { kind: "p" }> }) {
  if (!block.links) return <p>{block.text}</p>;

  const slots = Object.fromEntries(
    Object.entries(block.links).map(([key, link]) =>
      link.external
        ? [
            key,
            <a key={key} className="link" href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label}
            </a>,
          ]
        : [
            key,
            <Link key={key} className="link" href={link.href}>
              {link.label}
            </Link>,
          ],
    ),
  );
  return (
    <p>
      <Trans text={block.text} slots={slots} />
    </p>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case "p":
      return <Paragraph block={block} />;

    case "steps":
      return (
        <ol>
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ol>
      );

    case "bullets":
      return (
        <ul>
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );

    case "table":
      return (
        <div className="scroll-x">
          <table>
            <thead>
              <tr>
                {block.head.map((cell, i) => (
                  <th key={i}>{cell}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case "note":
      return <p className={`notice notice-${block.tone}`}>{block.text}</p>;

    case "video":
      return (
        <div className="card-sunken my-4 flex flex-wrap items-center justify-between gap-3 p-4">
          <span className="min-w-0">
            <span className="block text-[14px] font-medium">{block.title}</span>
            <span className="hint mt-1 block">{block.note}</span>
          </span>
          <a
            className="btn btn-secondary btn-sm"
            href={block.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {block.action}
          </a>
        </div>
      );

    case "definitions":
      return (
        <dl className="my-4 grid gap-4">
          {block.items.map((item, i) => (
            <div key={i}>
              <dt className="text-[14px] font-medium">{item.term}</dt>
              <dd className="hint mt-1">{item.detail}</dd>
            </div>
          ))}
        </dl>
      );
  }
}

export function TutorialSections({ sections }: { sections: TutorialSection[] }) {
  return (
    <div className="doc">
      {sections.map((section) => (
        <section key={section.id} id={section.id} className="scroll-mt-6">
          <h2>{section.title}</h2>
          {section.blocks.map((block, i) => (
            <BlockView key={i} block={block} />
          ))}
        </section>
      ))}
    </div>
  );
}
