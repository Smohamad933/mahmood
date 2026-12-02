using Microsoft.AspNetCore.Mvc;
using Minakari.Api.Domain;
using Minakari.Api.Infrastructure;
using Minakari.Api.Modules.Messaging;
using Minakari.Api.Modules.Orders;

namespace Minakari.Api.Controllers;

public record PostMessageRequest(string? Body, string? TicketPublicId, string Kind = "TEXT", int? DurationSeconds = null);
public record CreateTicketRequest(string Subject, string AssigneeSide, string? RelatedStatus, string? Description = null);

/// <summary>پیام‌ها و تیکت‌های سفارش (بخش ۹ و ۱۷ سند).</summary>
[ApiController]
[Route("api/v1/orders/{orderPublicId}")]
public class MessagesController(ChatService chat, CurrentUserProvider currentUserProvider) : ControllerBase
{
    [HttpPost("messages")]
    public async Task<IActionResult> Post(string orderPublicId, PostMessageRequest request, CancellationToken ct)
    {
        var user = await currentUserProvider.RequireAsync(ct);
        var kind = Enum.TryParse<MessageKind>(request.Kind, ignoreCase: true, out var parsed)
            ? parsed : MessageKind.Text;

        var message = await chat.PostMessageAsync(
            user, orderPublicId, kind, request.Body, request.DurationSeconds, request.TicketPublicId, ct);

        return Ok(new { publicId = message.PublicId, createdAtUtc = message.CreatedAt });
    }

    [HttpPost("tickets")]
    public async Task<IActionResult> CreateTicket(string orderPublicId, CreateTicketRequest request, CancellationToken ct)
    {
        var user = await currentUserProvider.RequireAsync(ct);
        var side = Enum.TryParse<MembershipRole>(request.AssigneeSide, ignoreCase: true, out var s)
            ? s : MembershipRole.Store;

        var ticket = await chat.CreateTicketAsync(user, orderPublicId, request.Subject, side, request.RelatedStatus, request.Description, ct);
        return Ok(new { publicId = ticket.PublicId, status = ticket.Status.ToString() });
    }

    [HttpPost("tickets/{ticketPublicId}/close")]
    public async Task<IActionResult> CloseTicket(string orderPublicId, string ticketPublicId, CancellationToken ct)
    {
        var user = await currentUserProvider.RequireAsync(ct);
        var ticket = await chat.CloseTicketAsync(user, ticketPublicId, ct);
        return Ok(new { publicId = ticket.PublicId, status = ticket.Status.ToString() });
    }
}
