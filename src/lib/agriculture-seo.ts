import type { Metadata } from "next";
import type { Lang } from "@/lib/i18n-paths";
import { pageMetadata } from "@/lib/seo";

/** The ফসলবন্ধু share picture (the same one the farmer app uses). */
const SHARE_IMAGE = { url: "/media/agriculture/og.png", width: 1200, height: 630, alt: "ফসলবন্ধু, Futels Agriculture: ধানের রোগ চেনা, আবহাওয়া আর বাজারদর" };

/** Title, description and share picture of the Futels Agriculture page, in Bangla or English. */
export function agricultureMetadata(lang: Lang): Metadata {
  const bn = lang === "bn";
  const base = pageMetadata({
    path: "/futels-agriculture",
    lang,
    title: bn ? "ফসলবন্ধু: কৃষকের আবহাওয়া, ধানের রোগ আর বাজারদর" : "ফসলবন্ধু: weather, rice diseases and market prices for farmers",
    description: bn
      ? "ফসলবন্ধু (Futels Agriculture): কৃষকের জন্য বিনামূল্যের বাংলা অ্যাপ। ইউনিয়ন বা ওয়ার্ডের আবহাওয়া, ধানের রোগ চেনার গাইড, পাতার ছবি দেখে রোগ চেনা আর আজকের সরকারি বাজারদর। অ্যান্ড্রয়েডে বা ব্রাউজারে।"
      : "ফসলবন্ধু (Futels Agriculture): a free Bangla app for farmers in Bangladesh. Weather for your union or ward, a rice disease guide, checking a leaf from a photo and today’s government market prices. On Android or in your browser.",
  });
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [SHARE_IMAGE] },
    twitter: { ...base.twitter, images: [SHARE_IMAGE] },
  };
}
