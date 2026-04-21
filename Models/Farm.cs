namespace FloodDamageAPI.Models
{
    public class Farm
    {
        public int Id { get; set; }
        public string Address { get; set; } = string.Empty;
        public string Condition { get; set; } = string.Empty;
        public int Chickens { get; set; }
        public double? Lat { get; set; }
        public double? Lng { get; set; }
        public string PhotosJson { get; set; } = "[]";
        public bool IsSynced { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
