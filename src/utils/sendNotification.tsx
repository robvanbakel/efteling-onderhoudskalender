import { Resend } from "resend";
import { Item, Status } from "./appendStatus";
import DefaultTemplate from "../emails/default-template.tsx";

export const sendNotification = async (
  resendApiKey: string,
  receiverTo: string,
  attractionsWithStatus: (Item & {
    status?: Status;
  })[],
) => {
  const resend = new Resend(resendApiKey);

  // Resend reports API errors in the result instead of throwing.
  const { data, error } = await resend.emails.send({
    from: "Rob van Bakel <ping@robvanbakel.com>",
    replyTo: "info@robvanbakel.com",
    to: receiverTo,
    subject: "Update: Efteling Onderhoudskalender",
    react: <DefaultTemplate attractions={attractionsWithStatus} />,
  });

  if (error) {
    throw new Error(`Resend: ${error.name}: ${error.message}`);
  }

  return data;
};
