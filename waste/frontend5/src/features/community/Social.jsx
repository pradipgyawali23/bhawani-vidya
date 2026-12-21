import React, { useState } from "react";
import { Copy, Check, Globe, Mail, Share2 } from "lucide-react";
import {
  FaFacebook,
  FaInstagram,
  FaYoutube,
  FaLinkedin,
  FaXTwitter,
  FaTelegram,
  FaViber,
  FaWhatsapp,
  FaTiktok,
  FaThreads,
  FaFacebookMessenger,
  FaPinterest,
  FaReddit,
  FaDiscord,
  FaBluesky,
  FaSnapchat,
} from "react-icons/fa6";
import { t } from "../../i18n/i18n";
import "./social.css";

const networks = [
  ["facebook.com fb.com fb.me", FaFacebook, "Facebook"],
  ["instagram.com", FaInstagram, "Instagram"],
  ["youtube.com youtu.be", FaYoutube, "YouTube"],
  ["linkedin.com", FaLinkedin, "LinkedIn"],
  ["x.com twitter.com", FaXTwitter, "X"],
  ["t.me telegram.me telegram.org", FaTelegram, "Telegram"],
  ["viber.com", FaViber, "Viber"],
  ["whatsapp.com wa.me", FaWhatsapp, "WhatsApp"],
  ["tiktok.com", FaTiktok, "TikTok"],
  ["threads.com threads.net", FaThreads, "Threads"],
  ["messenger.com m.me", FaFacebookMessenger, "Messenger"],
  ["pinterest.com pin.it", FaPinterest, "Pinterest"],
  ["reddit.com", FaReddit, "Reddit"],
  ["discord.gg discord.com", FaDiscord, "Discord"],
  ["bsky.app", FaBluesky, "Bluesky"],
  ["snapchat.com", FaSnapchat, "Snapchat"],
];

export function Profiles({ posts }) {
  const links = posts.flatMap((p) => {
    if (p.section !== "Social link") return [];
    let url;
    try {
      url = new URL(p.link);
    } catch {
      return [];
    }
    if (!["https:", "http:"].includes(url.protocol)) return [];
    const [, Icon, name] = networks.find(([domains]) =>
      domains
        .split(" ")
        .some((d) => url.hostname === d || url.hostname.endsWith("." + d)),
    ) || ["", Globe, url.hostname];
    return [
      <a
        key={p.id}
        href={url.href}
        target="_blank"
        rel="noopener noreferrer"
        title={p.title}
      >
        <Icon aria-hidden="true" />
        {name}
      </a>,
    ];
  });
  return links.length ? (
    <div className="social-widget">
      <strong>{t("Follow us")}</strong>
      <div className="social-row">{links}</div>
    </div>
  ) : null;
}

export function ShareLinks({
  url = location.origin + "/",
  title = "Shree Bhawani Vidyapeeth Secondary School",
}) {
  const [copied, set] = useState(false);
  const link = encodeURIComponent(url),
    subject = encodeURIComponent(title),
    message = encodeURIComponent(title + " " + url);
  const actions = [
    [
      "Facebook",
      FaFacebook,
      "https://www.facebook.com/sharer/sharer.php?u=" + link,
    ],
    ["WhatsApp", FaWhatsapp, "https://wa.me/?text=" + message],
    ["Viber", FaViber, "viber://forward?text=" + message],
    [
      "Telegram",
      FaTelegram,
      "https://t.me/share/url?url=" + link + "&text=" + subject,
    ],
    [
      "X",
      FaXTwitter,
      "https://twitter.com/intent/tweet?url=" + link + "&text=" + subject,
    ],
    [
      "LinkedIn",
      FaLinkedin,
      "https://www.linkedin.com/sharing/share-offsite/?url=" + link,
    ],
    [t("Email"), Mail, "mailto:?subject=" + subject + "&body=" + link],
  ];
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      set(true);
    } catch {
      window.prompt(t("Copy link"), url);
    }
  }
  return (
    <div className="social-row">
      {actions.map(([name, Icon, href]) => (
        <a
          key={name}
          href={href}
          aria-label={name}
          title={name}
          target={href.startsWith("https:") ? "_blank" : undefined}
          rel="noopener noreferrer"
        >
          <Icon aria-hidden="true" />
        </a>
      ))}
      <button type="button" onClick={copy} aria-live="polite">
        {copied ? <Check /> : <Copy />}
        {t(copied ? "Copied" : "Copy link")}
      </button>
      {navigator.share && (
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.share({ url, title });
            } catch (error) {
              if (error.name !== "AbortError") await copy();
            }
          }}
        >
          <Share2 />
          {t("More apps")}
        </button>
      )}
    </div>
  );
}
