import {
  Award,
  BadgeCheck,
  ClipboardCheck,
  FileCheck,
  Handshake,
  Leaf,
  MessageCircle,
  PackageCheck,
  Search,
  ShieldCheck,
  Truck,
  type LucideIcon,
} from "lucide-react";

/**
 * Editable marketing copy. Update this file to change the wording shown on the
 * home, about, contact and product pages. No other code changes are needed.
 */

export type Feature = { icon: LucideIcon; title: string; body: string };
export type Faq = { question: string; answer: string };

export const trustPoints: Feature[] = [
  {
    icon: Leaf,
    title: "Ethically sourced",
    body: "Specimens come from natural causes, licensed culls and documented historic collections only.",
  },
  {
    icon: FileCheck,
    title: "Paperwork where required",
    body: "If a species needs permits or paperwork, we tell you what is available for that piece before you decide.",
  },
  {
    icon: Award,
    title: "Museum-standard craft",
    body: "Anatomically accurate preparation using archival-grade materials built to last generations.",
  },
  {
    icon: PackageCheck,
    title: "Secure packing & delivery",
    body: "Every piece is individually protected and packed for safe domestic and international transit.",
  },
  {
    icon: Handshake,
    title: "Personal service",
    body: "You deal directly with us from first enquiry to delivery. No call centres or middlemen.",
  },
  {
    icon: ShieldCheck,
    title: "Condition you can trust",
    body: "Honest condition notes and extra photographs on request before you commit to anything.",
  },
];

export const enquirySteps: Feature[] = [
  {
    icon: Search,
    title: "Browse the collection",
    body: "Explore categories and view each piece from several angles with detailed descriptions.",
  },
  {
    icon: MessageCircle,
    title: "Enquire on WhatsApp",
    body: "Tap the enquiry button on any product. The name and link are included automatically.",
  },
  {
    icon: ClipboardCheck,
    title: "Confirm the details",
    body: "We share extra photos, condition notes, paperwork and a delivery quote tailored to you.",
  },
  {
    icon: Truck,
    title: "Secure delivery",
    body: "Once agreed, your piece is packed with care and shipped, or collected by appointment.",
  },
];

export const services: Feature[] = [
  {
    icon: Handshake,
    title: "Commissions & sourcing",
    body: "Looking for a specific species, pose or size? Tell us what you need and we will source or commission it.",
  },
  {
    icon: BadgeCheck,
    title: "Collector & interior projects",
    body: "Pieces for private collections, hospitality, retail displays, film sets and interior design schemes.",
  },
  {
    icon: Truck,
    title: "Worldwide shipping advice",
    body: "Guidance on packing, insurance and export requirements so your piece arrives safely and legally.",
  },
];

export const homeFaqs: Faq[] = [
  {
    question: "Is your taxidermy ethically sourced?",
    answer:
      "Yes. We do not take animals for taxidermy. Pieces come from natural deaths, licensed management culls, rescue and zoological sources, and established historic collections.",
  },
  {
    question: "How do I buy a piece?",
    answer:
      "Message us on WhatsApp from any product page, or use \u201cOrder this piece\u201d to place an order online. Either way we confirm availability, the final price and delivery with you before any payment.",
  },
  {
    question: "Do you provide paperwork for protected species?",
    answer:
      "Ask us before you buy. If a species is regulated, we explain what paperwork is available for that particular piece and discuss any import or export rules before you commit.",
  },
  {
    question: "Can you ship internationally?",
    answer:
      "Yes, subject to the species and local regulations. We pack each item securely and can quote tracked, insured delivery to most destinations.",
  },
];

export const contactFaqs: Faq[] = [
  {
    question: "How quickly will you reply?",
    answer:
      "WhatsApp is the fastest route and we aim to respond within one working day. Email and phone enquiries receive the same priority.",
  },
  {
    question: "Can I view a piece in person?",
    answer: "Yes. Viewings are by appointment only. Message us with the piece you are interested in and a preferred date.",
  },
  {
    question: "Do you accept commissions or custom requests?",
    answer:
      "Absolutely. Describe the species, pose, size and your timeframe and we will come back with options and an estimate.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "Bank transfer, JazzCash or Easypaisa, cash on delivery, or payment in person. Payment is arranged once we have confirmed your order with you; no payment is taken on the website.",
  },
  ...homeFaqs.slice(2),
];

export const productInfo: Faq[] = [
  {
    question: "Provenance & documentation",
    answer:
      "Ask us about the history of any piece. If the species needs permits or paperwork, we tell you what is available before you buy, so you can decide with full information.",
  },
  {
    question: "Condition & care",
    answer:
      "Ask us for close-up photographs and a condition note. Keep pieces out of direct sunlight, away from damp and heat sources, and dust gently with a soft brush.",
  },
  {
    question: "Delivery & packing",
    answer:
      "Items are individually wrapped and boxed for transit. We provide tracked, insured delivery quotes worldwide, or you can collect by appointment.",
  },
  {
    question: "How to buy",
    answer:
      "Tap “Enquire on WhatsApp” and we will confirm availability and arrange payment and delivery with you directly. There is no online checkout.",
  },
];
