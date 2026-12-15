import { stack } from "./stack.mjs";

export const social = `<!doctype html><meta charset="utf-8"><style>
  body{margin:0;width:1280px;height:640px;background:#f8f8f4;color:#1b1c19;font-family:Arial,sans-serif}
  main{position:absolute;left:80px;top:123px}
  strong{font-size:36px;letter-spacing:-.05em}
  h1{font-size:82px;letter-spacing:-.065em;line-height:1.04;margin:40px 0}
  span{color:#ea4514}
  p{font-size:23px;color:#585b54}
  svg{position:absolute;width:670px;top:4px;right:-5px}
</style><main><strong>Foundation</strong><h1>One standard.<br><span>Every AI agent.</span></h1><p>Shared rules, project skills and automated checks.</p></main>${stack()}`;
