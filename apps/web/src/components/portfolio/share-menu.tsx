"use client";

import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { shareCopy } from "./copy";

export interface ShareMenuProps {
  url: string;
  /** Text before the link in the WhatsApp message. */
  text: string;
  className?: string;
}

/** Copy link (with a 2 s "copied" state) or open WhatsApp with the link pre-filled. */
export function ShareMenu({ url, text, className }: ShareMenuProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Clipboard blocked (http, permissions): the WhatsApp option still works.
    }
  };
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" className={className} aria-label={shareCopy.share}>
          {copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
          <span className="max-sm:sr-only">{copied ? shareCopy.copied : shareCopy.share}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuItem onSelect={() => void copy()}>
          <Link2 aria-hidden="true" /> {shareCopy.copyLink}
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" /> {shareCopy.whatsApp}
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
