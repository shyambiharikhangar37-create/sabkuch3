export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, PUT, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Item-Id, X-File-Name, X-Title, X-Description, X-Subject",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "PUT" && request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
    }

    try {
      const itemId = request.headers.get("X-Item-Id") || `sabkuch_${Date.now()}`;
      const fileName = request.headers.get("X-File-Name") || "video.mp4";
      const title = decodeURIComponent(request.headers.get("X-Title") || "Sabkuch Video");
      const description = decodeURIComponent(request.headers.get("X-Description") || "");
      const subject = decodeURIComponent(request.headers.get("X-Subject") || "sabkuch_video_app_v1");

      const archivePutUrl = "https://" + `s3.us.archive.org/${itemId}/${fileName}`;

      const archiveResp = await fetch(archivePutUrl, {
        method: "PUT",
        headers: {
          "Authorization": `LOW ${env.ARCHIVE_ACCESS_KEY}:${env.ARCHIVE_SECRET_KEY}`,
          "Content-Type": request.headers.get("Content-Type") || "video/mp4",
          "x-archive-auto-make-bucket": "1",
          "x-archive-meta-mediatype": "movies",
          "x-archive-meta-title": title,
          "x-archive-meta-description": description,
          "x-archive-meta-subject": subject,
        },
        body: request.body,
      });

      if (!archiveResp.ok) {
        const errText = await archiveResp.text();
        return new Response(JSON.stringify({ success: false, error: errText }), {
          status: archiveResp.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const finalUrl = "https://" + `archive.org/download/${itemId}/${fileName}`;
      return new Response(JSON.stringify({ success: true, videoUrl: finalUrl }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ success: false, error: err.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  },
};
