import { stack } from "./stack.mjs";

export const social = `<!doctype html><meta charset="utf-8"><style>
  body{margin:0;width:1280px;height:640px;background:radial-gradient(circle at 75% 50%,#132851,#060a13 58%);color:white;font-family:Arial,sans-serif}
  main{position:absolute;left:80px;top:125px}
  strong{font-size:36px;letter-spacing:-.05em}
  h1{font-size:82px;letter-spacing:-.065em;line-height:1.04;margin:40px 0}
  span{color:#71baff}
  p{font-size:25px;color:#c7d4ee}
  svg{position:absolute;width:670px;top:4px;right:-20px}
</style><main><strong>Foundation</strong><h1>One foundation.<br><span>Every AI agent.</span></h1><p>Shared rules, project skills and automated checks.</p></main>${stack()}`;
