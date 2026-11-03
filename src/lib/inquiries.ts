import "server-only";
import { getDb } from "./mongodb";
import type { ContactTopic } from "./contact-topics";

// Messages sent from the /contact form, one document each (the `inquiries` collection).
export type InquiryDoc = {
  name: string;
  email: string;
  topic: ContactTopic;
  organization: string;
  message: string;
  createdAt: Date;
};

export async function saveInquiry(inquiry: Omit<InquiryDoc, "createdAt">): Promise<void> {
  await (await getDb()).collection<InquiryDoc>("inquiries").insertOne({ ...inquiry, createdAt: new Date() });
}
