export const dungeonRooms = [
  { name: "Entrada da Masmorra", label: "Entrada", description: "A escadaria termina entre pedras cobertas de cinza. O ar frio traz o eco de passos que ninguém deu.", threshold: "Uma porta de ferro separa a entrada dos corredores inferiores. O selo começa a girar sozinho." },
  { name: "Calabouço", label: "Calabouço", description: "Grades antigas dividem os corredores. De trás delas, sussurros repetem os nomes dos viajantes.", threshold: "A porta do calabouço geme nas dobradiças. Entre as frestas, uma voz exige que alguém entregue sua sorte." },
  { name: "Sala de Tortura", label: "Sala de Tortura", description: "Uma luz violeta dança sobre os instrumentos esquecidos. As paredes parecem guardar cada lamento.", threshold: "Runas antigas cobrem a passagem para a sala de tortura. A pedra vibra enquanto o selo aguarda o resultado do desafio." },
  { name: "Cripta", label: "Cripta", description: "Lápides sem nome cercam um altar rachado. Algo se move sob as pedras.", threshold: "O selo da cripta reage à aproximação do grupo. A fortuna decidirá o que espera além da porta." },
  { name: "Salão do Trono", label: "Salão do Trono", description: "O trono espera no fim da masmorra. Uma presença antiga ocupa o silêncio do salão.", threshold: "O último selo se rompe. Do outro lado, o soberano aguarda." },
] as const;

export function roomDetails(room: number) {
  return dungeonRooms[Math.max(0, Math.min(dungeonRooms.length - 1, room - 1))];
}
