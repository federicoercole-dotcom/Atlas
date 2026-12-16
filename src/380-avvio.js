draw();(async()=>{const fromLink=/access_token|type=recovery|[?&]code=/.test(location.hash+location.search);if(sb&&!fromLink)await idleCheck();else touch();route()})();
