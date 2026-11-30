import { FriendRequestsListener } from "@/components/app/FriendRequestsListener";

import { TwoFactorBanner } from "@/components/app/TwoFactorBanner";
import { OutstandingTicketsAlert } from "@/components/app/OutstandingTicketsAlert";
import { UnclaimedTicketsNotifier } from "@/components/app/UnclaimedTicketsNotifier";
import { TicketAssignedAlert } from "@/components/app/TicketAssignedAlert";
import { PaymentConfirmedAlert } from "@/components/app/PaymentConfirmedAlert";
import { TicketHelpRequestedAlert } from "@/components/app/TicketHelpRequestedAlert";
import { StaffGenderPrompt } from "@/components/app/StaffGenderPrompt";
import { usePushRegister } from "@/hooks/use-push-register";
import { useLocation } from "@tanstack/react-router";
import { SupportNotificationScope } from "@/components/app/SupportNotificationScope";

export function ApprovedDeferredExtras({ notificationsOnly = false }: { notificationsOnly?: boolean }) {
  usePushRegister();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isSoundTestPage = (pathname === "/admin-sounds" || pathname === "/fan-zone-sounds");

  return (
    <>
      {!notificationsOnly && <TwoFactorBanner />}
      <SupportNotificationScope><FriendRequestsListener /></SupportNotificationScope>

      <SupportNotificationScope>
      {!isSoundTestPage && <OutstandingTicketsAlert />}
      <UnclaimedTicketsNotifier />
      <TicketAssignedAlert />
      <PaymentConfirmedAlert />
      <TicketHelpRequestedAlert />
      </SupportNotificationScope>
      {!notificationsOnly && <StaffGenderPrompt />}
    </>
  );
}
