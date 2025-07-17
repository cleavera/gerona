import { Mock } from '../../test-utils.js';
import { Password } from './password.js';

export class PasswordMock implements Mock<Password> {
  public site: string;
  public username: string;
  public password: string;
  public description: string | null;

  constructor(site: string = 'mysite.com', username: string = 'myuser', password: string = 'mypassword', description: string | null = null) {
    this.site = site;
    this.username = username;
    this.password = password;
    this.description = description;
  }
}
