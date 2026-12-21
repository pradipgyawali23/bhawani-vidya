import React from "react";

export function DatePair({ post }) {
  const date = post.event_date || post.published_day;
  if (!date) return null;
  const ad = new Date(date + "T12:00:00").toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  return (
    <time className="datepair" dateTime={date}>
      {post.bs && <span lang="ne">{post.bs}</span>}{" "}
      {post.bs ? "(" + ad + ")" : ad}
    </time>
  );
}
export const bytes = (size) =>
  size >= 1048576
    ? (size / 1048576).toFixed(1) + " MB"
    : Math.ceil(size / 1024) + " KB";
export const fileUrl = (file) => "/api/media/" + file.id;
export const imagesOf = (post) =>
  post.files.filter((file) => file.kind === "image");

export function Photo({ file, large = false }) {
  if (file.url) return <img src={large ? file.url : file.thumbnail || file.url} alt={file.alt} loading={large ? "eager" : "lazy"} />;
  const src = fileUrl(file);
  return (
    <img
      src={src + (large ? "" : "?size=small")}
      loading={large ? "eager" : "lazy"}
      decoding="async"
      srcSet={
        large
          ? undefined
          : src + "?size=small 400w, " + src + "?size=medium 840w"
      }
      sizes={large ? undefined : "(max-width:700px) 88vw, 365px"}
      alt={file.alt}
    />
  );
}
