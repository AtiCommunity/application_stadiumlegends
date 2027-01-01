/** The secret of a mail link sits after the #: browsers never send that part to a server. */
export const linkToken = () => new URLSearchParams(location.hash.slice(1)).get("token") ?? "";

/** Takes a used link out of the address bar and of the history. */
export const forgetLink = () => history.replaceState(null, "", location.pathname);
