export class Password {
  public site: string;
  public username: string;
  public password: string;
  public description: string | null;

  constructor(site: string, username: string, password: string, description: string | null = null) {
    this.site = site;
    this.username = username;
    this.password = password;
    this.description = description;
  }
}
