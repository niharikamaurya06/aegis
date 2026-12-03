import os, io, time; os.environ["AEGIS_STUB"]="1"; os.environ["AEGIS_ITERS"]="15"; os.environ["AEGIS_BUDGET_S"]="60"
from fastapi.testclient import TestClient
from PIL import Image
from skimage import data
import server
def png(im,fmt="PNG"):
    b=io.BytesIO(); im.save(b,fmt); return b.getvalue()
with TestClient(server.app) as c:
    print("health",c.health() if hasattr(c,'health') else c.get("/health").json())
    r=c.post("/immunize",files={"image":("a.png",png(Image.fromarray(data.astronaut())),"image/png")}); print("submit",r.status_code,r.json())
    jid=r.json()["job_id"]
    for _ in range(100):
        j=c.get(f"/immunize/{jid}").json()
        if j["status"] in("done","failed"): break
        time.sleep(0.3)
    print({k:j[k] for k in j if k!="metrics"}); print("metrics keys",list(j.get("metrics",{}))[:6])
    f=c.get(j["immunized_image_url"]); print("download",f.status_code,Image.open(io.BytesIO(f.content)).size)
    print("bad file ->",c.post("/immunize",files={"image":("a.txt",b"hello","text/plain")}).status_code)
    print("too big  ->",c.post("/immunize",files={"image":("a.png",b"0"*(16*1024*1024),"image/png")}).status_code)
    print("tiny img ->",end=" ")
    r=c.post("/immunize",files={"image":("t.png",png(Image.new("RGB",(30,30))),"image/png")}); jid=r.json()["job_id"]; time.sleep(1.5); print(c.get(f"/immunize/{jid}").json()["result_status"])
    print("unknown job ->",c.get("/immunize/nope").status_code)
