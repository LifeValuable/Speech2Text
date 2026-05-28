package com.transcriber.service;

final class EmailTemplates {

    private final String baseUrl;

    EmailTemplates(String baseUrl) {
        this.baseUrl = baseUrl;
    }

    String verification(String link) {
        return base(
            "Подтвердите email — Transcriber Pro",
            "✉",
            "#eef2ff", "#6366f1",
            h1("Подтвердите ваш email") +
            p("Добро пожаловать в Transcriber Pro! Нажмите кнопку ниже, чтобы подтвердить адрес и начать работу.") +
            button("Подтвердить email", link) +
            hint("Ссылка действительна 24 часа. Если вы не регистрировались — просто проигнорируйте это письмо.")
        );
    }

    String passwordReset(String link) {
        return base(
            "Сброс пароля — Transcriber Pro",
            "🔐", // 🔐
            "#fef3c7", "#d97706",
            h1("Сброс пароля") +
            p("Мы получили запрос на сброс пароля. Нажмите кнопку ниже, чтобы задать новый пароль для вашего аккаунта.") +
            button("Сбросить пароль", link) +
            hint("Ссылка действительна 1 час. Если вы не запрашивали сброс — просто проигнорируйте это письмо.")
        );
    }

    String transcriptionComplete(String filename, String dashboardLink) {
        return base(
            "Транскрипция готова — Transcriber Pro",
            "✓",
            "#dcfce7", "#16a34a",
            h1("Транскрипция готова!") +
            p("Ваш файл <strong style=\"color:#0f172a;\">" + esc(filename) + "</strong> успешно обработан. " +
              "Откройте его в личном кабинете, чтобы просмотреть, отредактировать и экспортировать результат.") +
            button("Открыть транскрипцию", dashboardLink)
        );
    }

    String accountDeletion() {
        return base(
            "Аккаунт удалён — Transcriber Pro",
            "👋", // 👋
            "#f1f5f9", "#64748b",
            h1("Аккаунт удалён") +
            p("Ваш аккаунт Transcriber Pro и все связанные данные безвозвратно удалены. Мы сожалеем о вашем уходе.") +
            p("Если это произошло по ошибке или у вас есть вопросы, напишите нам: " +
              "<a href=\"mailto:support@transcriberpro.ru\" style=\"color:#6366f1;text-decoration:none;font-weight:500;\">support@transcriberpro.ru</a>")
        );
    }

    String welcome(String name, String dashboardLink) {
        String greeting = (name != null && !name.isBlank()) ? "Добро пожаловать, " + esc(name) + "!" : "Добро пожаловать!";
        return base(
            "Добро пожаловать — Transcriber Pro",
            "🎙", // 🎙
            "#eef2ff", "#6366f1",
            h1(greeting) +
            p("Вы успешно зарегистрировались в Transcriber Pro. Загрузите первый аудиофайл — и через несколько минут получите готовый текст.") +
            features(
                new String[]{"Поддержка MP3, MP4, WAV, M4A и многих других форматов"},
                new String[]{"Точные временные метки для каждого слова"},
                new String[]{"Экспорт в DOCX, PDF, SRT одним нажатием"}
            ) +
            button("Перейти в личный кабинет", dashboardLink)
        );
    }

    String limitWarning(long used, int limit, boolean atLimit, String pricingLink) {
        String title = atLimit ? "Лимит минут исчерпан" : "Лимит минут почти исчерпан";
        String text = atLimit
            ? "Вы использовали все <strong style=\"color:#0f172a;\">" + limit + " минут</strong>, доступных в этом месяце. " +
              "Для продолжения работы перейдите на платный тариф."
            : "Вы использовали <strong style=\"color:#0f172a;\">" + used + " из " + limit + " минут</strong> в этом месяце. " +
              "Чтобы не остановиться на полуслове — перейдите на платный тариф.";
        return base(
            title + " — Transcriber Pro",
            atLimit ? "⛔" : "⚠️", // ⛔ / ⚠️
            atLimit ? "#fee2e2" : "#fef3c7",
            atLimit ? "#dc2626" : "#d97706",
            h1(title) + p(text) + button("Выбрать тариф", pricingLink)
        );
    }

    String emailChangeVerification(String link) {
        return base(
            "Подтвердите новый email — Transcriber Pro",
            "✉",
            "#eef2ff", "#6366f1",
            h1("Подтвердите новый email") +
            p("Вы запросили смену email-адреса аккаунта Transcriber Pro. Нажмите кнопку ниже для подтверждения нового адреса.") +
            button("Подтвердить новый email", link) +
            hint("Ссылка действительна 24 часа. Если вы не запрашивали смену — просто проигнорируйте это письмо.")
        );
    }

    String bugReportAlert(String reportId, String subject, String contactEmail, String adminLink) {
        return base(
            "[Bug Report] " + subject,
            "🐛", // 🐛
            "#fef3c7", "#d97706",
            h1("Новое сообщение об ошибке") +
            infoTable(
                new String[]{"ID", reportId},
                new String[]{"Тема", subject},
                new String[]{"Контакт", contactEmail != null && !contactEmail.isBlank() ? contactEmail : "не указан"}
            ) +
            button("Открыть в панели администратора", adminLink)
        );
    }

    // ── layout ────────────────────────────────────────────────────────────────

    private String base(String title, String icon, String iconBg, String accentColor, String body) {
        return "<!DOCTYPE html>\n"
            + "<html lang=\"ru\">\n"
            + "<head>\n"
            + "<meta charset=\"UTF-8\">\n"
            + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n"
            + "<title>" + esc(title) + "</title>\n"
            + "</head>\n"
            + "<body style=\"margin:0;padding:0;background-color:#f1f5f9;"
            + "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;\">\n"
            + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\">\n"
            + "<tr><td align=\"center\" style=\"padding:48px 16px;\">\n"

            // wrapper
            + "<table role=\"presentation\" width=\"560\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\""
            + " style=\"max-width:560px;width:100%;\">\n"

            // logo row
            + "<tr><td align=\"center\" style=\"padding-bottom:28px;\">\n"
            + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\"><tr>\n"
            + "<td style=\"background:#6366f1;border-radius:10px;width:38px;height:38px;"
            + "text-align:center;vertical-align:middle;\">"
            + "<span style=\"color:#ffffff;font-size:15px;font-weight:700;line-height:38px;letter-spacing:-0.5px;\">TP</span></td>\n"
            + "<td style=\"padding-left:10px;\">"
            + "<span style=\"font-size:18px;font-weight:700;color:#0f172a;letter-spacing:-0.3px;\">Transcriber Pro</span>"
            + "</td>\n"
            + "</tr></table>\n"
            + "</td></tr>\n"

            // card
            + "<tr><td style=\"background:#ffffff;border-radius:20px;padding:40px 44px;"
            + "box-shadow:0 1px 4px rgba(0,0,0,0.07),0 0 0 1px rgba(0,0,0,0.04);\">\n"

            // icon circle
            + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"margin-bottom:22px;\"><tr>\n"
            + "<td style=\"background:" + iconBg + ";border-radius:14px;width:52px;height:52px;"
            + "text-align:center;vertical-align:middle;\">"
            + "<span style=\"font-size:26px;line-height:52px;\">" + icon + "</span></td>\n"
            + "</tr></table>\n"

            + body

            + "</td></tr>\n"

            // footer
            + "<tr><td align=\"center\" style=\"padding-top:28px;\">\n"
            + "<p style=\"margin:0;font-size:12px;color:#94a3b8;line-height:1.7;\">\n"
            + "© 2026 Transcriber Pro"
            + " &nbsp;·&nbsp; <a href=\"" + baseUrl + "/privacy\" style=\"color:#6366f1;text-decoration:none;\">Конфиденциальность</a>"
            + " &nbsp;·&nbsp; <a href=\"" + baseUrl + "/offer\" style=\"color:#6366f1;text-decoration:none;\">Оферта</a>"
            + " &nbsp;·&nbsp; <a href=\"" + baseUrl + "/contacts\" style=\"color:#6366f1;text-decoration:none;\">Контакты</a>"
            + "\n</p>\n"
            + "<p style=\"margin:6px 0 0;font-size:11px;color:#cbd5e1;\">"
            + "Вы получили это письмо, так как зарегистрированы в Transcriber Pro.</p>\n"
            + "</td></tr>\n"

            + "</table>\n"
            + "</td></tr>\n"
            + "</table>\n"
            + "</body>\n"
            + "</html>";
    }

    // ── elements ──────────────────────────────────────────────────────────────

    private static String h1(String text) {
        return "<h1 style=\"margin:0 0 14px;font-size:24px;font-weight:700;color:#0f172a;"
            + "letter-spacing:-0.4px;line-height:1.3;\">" + text + "</h1>\n";
    }

    private static String p(String html) {
        return "<p style=\"margin:0 0 20px;font-size:15px;color:#475569;line-height:1.65;\">" + html + "</p>\n";
    }

    private static String hint(String text) {
        return "<p style=\"margin:20px 0 0;font-size:13px;color:#94a3b8;line-height:1.6;"
            + "border-top:1px solid #f1f5f9;padding-top:20px;\">" + text + "</p>\n";
    }

    private static String button(String text, String href) {
        return "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"margin:4px 0 24px;\">\n"
            + "<tr><td style=\"border-radius:10px;background:#6366f1;\">\n"
            + "<a href=\"" + href + "\" style=\"display:inline-block;padding:13px 28px;font-size:15px;"
            + "font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;letter-spacing:-0.1px;\">"
            + text + "</a>\n"
            + "</td></tr></table>\n";
    }

    private static String features(String[]... items) {
        StringBuilder sb = new StringBuilder();
        sb.append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\""
            + " style=\"margin:0 0 24px;background:#f8fafc;border-radius:12px;\">\n");
        for (String[] item : items) {
            sb.append("<tr><td style=\"padding:11px 16px;font-size:14px;color:#475569;border-bottom:1px solid #f1f5f9;\">"
                + "<span style=\"color:#6366f1;font-weight:700;margin-right:10px;\">✓</span>"
                + item[0] + "</td></tr>\n");
        }
        sb.append("</table>\n");
        return sb.toString();
    }

    private static String infoTable(String[]... rows) {
        StringBuilder sb = new StringBuilder();
        sb.append("<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\""
            + " style=\"margin:0 0 24px;border-radius:12px;overflow:hidden;\">\n");
        for (int i = 0; i < rows.length; i++) {
            String bg = (i % 2 == 0) ? "#f8fafc" : "#f1f5f9";
            sb.append("<tr>")
              .append("<td style=\"width:90px;padding:11px 14px;font-size:13px;color:#94a3b8;background:")
              .append(bg).append(";font-weight:500;\">").append(rows[i][0]).append("</td>")
              .append("<td style=\"padding:11px 14px;font-size:13px;color:#0f172a;font-weight:500;background:")
              .append(bg).append(";border-left:1px solid #e2e8f0;\">").append(esc(rows[i][1])).append("</td>")
              .append("</tr>\n");
        }
        sb.append("</table>\n");
        return sb.toString();
    }

    static String esc(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
